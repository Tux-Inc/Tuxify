// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// One-time codes of the mobile app logins: expiry, PKCE, single use across
// replicas (NATS KV revision check).
import { createHash } from "node:crypto";
import type { KV } from "@nats-io/kv";
import {
    MemoryAppExchangeStore,
    NatsKvAppExchangeStore,
    challengeOf,
    isCodeChallenge,
    isCodeVerifier,
    redeem,
} from "../app-exchange.js";

const verifier = "a".repeat(43);
const challenge = createHash("sha256").update(verifier).digest("base64url");

/** KV bucket in memory, with the revision rules of NATS KV. */
function fakeKv() {
    const entries = new Map<string, { value: string; revision: number }>();
    let sequence = 0;
    return {
        async create(key: string, value: string) {
            if (entries.has(key)) throw new Error("wrong last sequence");
            entries.set(key, { value, revision: ++sequence });
        },
        async get(key: string) {
            const entry = entries.get(key);
            return entry
                ? {
                      operation: "PUT",
                      revision: entry.revision,
                      json: () => JSON.parse(entry.value),
                  }
                : null;
        },
        async delete(key: string, opts?: { previousSeq?: number }) {
            const entry = entries.get(key);
            if (
                !entry ||
                (opts?.previousSeq && entry.revision !== opts.previousSeq)
            ) {
                throw new Error("wrong last sequence");
            }
            entries.delete(key);
        },
    };
}

describe("App exchange codes", () => {
    it("checks the PKCE formats and computes the S256 challenge", () => {
        expect(challengeOf(verifier)).toBe(challenge);
        expect(isCodeChallenge(challenge)).toBe(true);
        expect(isCodeChallenge("plain-text")).toBe(false);
        expect(isCodeVerifier(verifier)).toBe(true);
        expect(isCodeVerifier("short")).toBe(false);
        expect(isCodeVerifier("a".repeat(129))).toBe(false);
    });

    it("refuses an expired code", async () => {
        const store = new MemoryAppExchangeStore();
        await store.put("c1", {
            refreshToken: "rt",
            challenge,
            expiresAt: 1_000,
        });
        expect(await redeem(store, "c1", verifier, 999)).toBe("rt");
        await store.put("c2", {
            refreshToken: "rt",
            challenge,
            expiresAt: 1_000,
        });
        expect(await redeem(store, "c2", verifier, 1_000)).toBeNull();
    });

    it("lets only one of two concurrent exchanges take a code (NATS KV)", async () => {
        const kv = fakeKv();
        const store = new NatsKvAppExchangeStore(
            async () => kv as unknown as KV,
        );
        await store.put("code", {
            refreshToken: "rt",
            challenge,
            expiresAt: Date.now() + 60_000,
        });
        const results = await Promise.all([
            redeem(store, "code", verifier),
            redeem(store, "code", verifier),
        ]);
        expect(results.filter((r) => r === "rt")).toHaveLength(1);
        expect(results.filter((r) => r === null)).toHaveLength(1);
    });
});
