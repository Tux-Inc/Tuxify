/*
SPDX-License-Identifier: LGPL-3.0-or-later
Copyright (c) 2023 Tux Inc.
Description: One-time codes of the OAuth sign-in of the mobile app
*/

import { createHash, randomBytes } from "node:crypto";
import type { KV } from "@nats-io/kv";
import { kvKey, safeEqual } from "@tuxify/common";

/**
 * OAuth sign-in from the mobile app (RFC 8252, with PKCE as in RFC 7636).
 * The provider pages open in the system browser, which does not share its
 * cookies with the app: instead of the refresh cookie, the callback gives the
 * app a one-time code (through an App Link / Universal Link), which the app
 * exchanges, with the verifier only it knows, for its refresh cookie.
 */

/** Injection token of the AppExchangeStore. */
export const APP_EXCHANGE_STORE = "APP_EXCHANGE_STORE";

/** A code is valid this long after the provider callback. */
export const APP_EXCHANGE_TTL_MS = 60_000;

export interface PendingExchange {
    refreshToken: string;
    /** S256 code challenge sent by the app when it started the login. */
    challenge: string;
    expiresAt: number;
}

/** Where the codes wait for the app (single use). */
export interface AppExchangeStore {
    put(code: string, exchange: PendingExchange): Promise<void>;
    /** Returns the exchange and removes it, or null if unknown or used. */
    take(code: string): Promise<PendingExchange | null>;
}

/** RFC 7636: BASE64URL(SHA256(verifier)), always 43 characters. */
export function isCodeChallenge(value: unknown): value is string {
    return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

/** RFC 7636: 43 to 128 unreserved characters. */
export function isCodeVerifier(value: unknown): value is string {
    return typeof value === "string" && /^[A-Za-z0-9._~-]{43,128}$/.test(value);
}

export function challengeOf(verifier: string): string {
    return createHash("sha256").update(verifier).digest("base64url");
}

export function newExchangeCode(): string {
    return randomBytes(32).toString("base64url");
}

/**
 * Takes the exchange of `code` if the verifier matches its challenge and it
 * has not expired; the code is used up either way.
 */
export async function redeem(
    store: AppExchangeStore,
    code: string,
    verifier: string,
    now = Date.now(),
): Promise<string | null> {
    const exchange = await store.take(code);
    if (!exchange || exchange.expiresAt <= now) return null;
    return safeEqual(challengeOf(verifier), exchange.challenge)
        ? exchange.refreshToken
        : null;
}

/** In memory: unit tests only (one process). */
export class MemoryAppExchangeStore implements AppExchangeStore {
    private readonly exchanges = new Map<string, PendingExchange>();

    async put(code: string, exchange: PendingExchange): Promise<void> {
        this.exchanges.set(code, exchange);
    }

    async take(code: string): Promise<PendingExchange | null> {
        const exchange = this.exchanges.get(code) ?? null;
        this.exchanges.delete(code);
        return exchange;
    }
}

/**
 * NATS KV bucket shared by the replicas. take() deletes the entry only if it
 * is still the one it read (revision check): two concurrent exchanges of the
 * same code cannot both succeed.
 */
export class NatsKvAppExchangeStore implements AppExchangeStore {
    private bucket?: Promise<KV>;

    constructor(private readonly open: () => Promise<KV>) {}

    private kv(): Promise<KV> {
        this.bucket ??= this.open().catch((error: unknown) => {
            this.bucket = undefined; // retry on the next call
            throw error;
        });
        return this.bucket;
    }

    async put(code: string, exchange: PendingExchange): Promise<void> {
        await (await this.kv()).create(kvKey(code), JSON.stringify(exchange));
    }

    async take(code: string): Promise<PendingExchange | null> {
        const kv = await this.kv();
        const key = kvKey(code);
        const entry = await kv.get(key);
        if (!entry || entry.operation !== "PUT") return null;
        try {
            await kv.delete(key, { previousSeq: entry.revision });
        } catch {
            return null; // taken meanwhile by another request
        }
        return entry.json<PendingExchange>();
    }
}
