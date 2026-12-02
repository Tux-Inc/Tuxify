/*
SPDX-License-Identifier: LGPL-3.0-or-later
Copyright (c) 2023 Tux Inc.
Description: Rate limit counters in a NATS KV bucket, shared by the replicas
*/

import type { KV } from "@nats-io/kv";
import type { ThrottlerStorage } from "@nestjs/throttler";
import { kvKey } from "@tuxify/common";

/** What the throttler guard expects for one hit (not exported by the package). */
type ThrottlerStorageRecord = Awaited<
    ReturnType<ThrottlerStorage["increment"]>
>;

/** Counter of one key and throttler, as stored in the bucket. */
export interface ThrottleState {
    /** Hits in the current window. */
    hits: number;
    /** End of the current window (ms since epoch). */
    expiresAt: number;
    /** End of the block, 0 when not blocked (ms since epoch). */
    blockExpiresAt: number;
}

/**
 * Next state after one hit: a fixed window of `ttl` ms; past `limit` hits
 * the key is blocked for `blockDuration` ms. Same rules as the Redis storage
 * used before (@nest-lab/throttler-storage-redis). Durations in the record
 * are in seconds, as the throttler guard expects.
 */
export function nextThrottleState(
    previous: ThrottleState | undefined,
    now: number,
    ttl: number,
    limit: number,
    blockDuration: number,
): { state: ThrottleState; record: ThrottlerStorageRecord } {
    const windowOpen = previous !== undefined && previous.expiresAt > now;
    const hits = windowOpen ? previous.hits + 1 : 1;
    const expiresAt = windowOpen ? previous.expiresAt : now + ttl;

    let blockExpiresAt =
        previous !== undefined && previous.blockExpiresAt > now
            ? previous.blockExpiresAt
            : 0;
    if (blockExpiresAt === 0 && hits > limit) {
        blockExpiresAt = now + blockDuration;
    }
    const isBlocked = blockExpiresAt > 0;

    return {
        state: { hits, expiresAt, blockExpiresAt },
        record: {
            totalHits: hits,
            timeToExpire: Math.ceil((expiresAt - now) / 1000),
            isBlocked,
            timeToBlockExpire: isBlocked
                ? Math.ceil((blockExpiresAt - now) / 1000)
                : 0,
        },
    };
}

/** Attempts before giving up when other replicas keep updating the key. */
const MAX_ATTEMPTS = 10;

/**
 * Throttler storage on a NATS KV bucket. Each hit reads the counter and
 * writes the next one only if nobody changed it meanwhile (revision check),
 * retrying otherwise: the counters stay exact with several replicas.
 */
export class NatsKvThrottlerStorage implements ThrottlerStorage {
    private bucket?: Promise<KV>;

    constructor(
        private readonly open: () => Promise<KV>,
        private readonly now: () => number = Date.now,
    ) {}

    private kv(): Promise<KV> {
        this.bucket ??= this.open().catch((error: unknown) => {
            this.bucket = undefined; // retry on the next call
            throw error;
        });
        return this.bucket;
    }

    async increment(
        key: string,
        ttl: number,
        limit: number,
        blockDuration: number,
        throttlerName: string,
    ): Promise<ThrottlerStorageRecord> {
        const kv = await this.kv();
        const entryKey = kvKey(`${throttlerName}:${key}`);

        for (let attempt = 1; ; attempt++) {
            const entry = await kv.get(entryKey);
            const current =
                entry && entry.operation === "PUT"
                    ? (entry.json() as ThrottleState)
                    : undefined;
            const { state, record } = nextThrottleState(
                current,
                this.now(),
                ttl,
                limit,
                blockDuration,
            );
            const value = JSON.stringify(state);
            try {
                if (entry) {
                    // also after a delete marker: the revision still applies
                    await kv.update(entryKey, value, entry.revision);
                } else {
                    await kv.create(entryKey, value);
                }
                return record;
            } catch (error) {
                // another replica wrote first: read again
                if (attempt >= MAX_ATTEMPTS) throw error;
            }
        }
    }
}
