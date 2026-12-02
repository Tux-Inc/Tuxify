/*
SPDX-License-Identifier: LGPL-3.0-or-later
Copyright (c) 2023 Tux Inc.
Description: Keyv store on a NATS KV bucket (revoked refresh tokens)
*/

import type { KV } from "@nats-io/kv";
import { kvKey } from "@tuxify/common";

/**
 * Asynchronous Map on a NATS KV bucket, for Keyv (cache-manager). Keyv adds
 * the namespace and checks the expiry of each entry itself; the bucket's own
 * max age removes old entries on the server side.
 *
 * The bucket is opened on first use, so that the service starts even if
 * NATS is not ready yet.
 */
export class NatsKvStore {
    private bucket?: Promise<KV>;

    constructor(private readonly open: () => Promise<KV>) {}

    private kv(): Promise<KV> {
        this.bucket ??= this.open().catch((error: unknown) => {
            this.bucket = undefined; // retry on the next call
            throw error;
        });
        return this.bucket;
    }

    async get(key: string): Promise<unknown> {
        const entry = await (await this.kv()).get(kvKey(key));
        if (!entry || entry.operation !== "PUT") return undefined;
        return JSON.parse(entry.string());
    }

    async set(key: string, value: unknown): Promise<boolean> {
        await (await this.kv()).put(kvKey(key), JSON.stringify(value));
        return true;
    }

    async delete(key: string): Promise<boolean> {
        await (await this.kv()).delete(kvKey(key));
        return true;
    }

    async clear(): Promise<void> {
        const kv = await this.kv();
        for await (const key of await kv.keys()) {
            await kv.delete(key);
        }
    }
}
