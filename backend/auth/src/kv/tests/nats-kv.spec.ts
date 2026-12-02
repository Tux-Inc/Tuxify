/*
SPDX-License-Identifier: LGPL-3.0-or-later
Copyright (c) 2023 Tux Inc.
Description: Tests of the NATS KV stores (revoked tokens, rate limit)
*/

import type { KV } from "@nats-io/kv";
import { Keyv } from "keyv";
import { NatsKvStore } from "../nats-kv.store.js";
import {
    NatsKvThrottlerStorage,
    nextThrottleState,
} from "../nats-kv-throttler.storage.js";

type Operation = "PUT" | "DEL";

/** In-memory KV bucket with the revision rules of NATS KV. */
class FakeKv {
    private entries = new Map<
        string,
        { value: string; revision: number; operation: Operation }
    >();
    private sequence = 0;
    /** Called before each update, to simulate another replica writing. */
    beforeUpdate?: (key: string) => void;

    /** Synchronous write, as another replica would do meanwhile. */
    putNow(key: string, value: string) {
        return this.write(key, value, "PUT");
    }

    peek(key: string) {
        return this.entries.get(key);
    }

    private write(key: string, value: string, operation: Operation) {
        this.entries.set(key, { value, operation, revision: ++this.sequence });
        return this.sequence;
    }

    async get(key: string) {
        const entry = this.entries.get(key);
        if (!entry) return null;
        return {
            ...entry,
            string: () => entry.value,
            json: () => JSON.parse(entry.value),
        };
    }

    async put(key: string, value: string) {
        return this.write(key, value, "PUT");
    }

    async create(key: string, value: string) {
        if (this.entries.get(key)?.operation === "PUT") {
            throw new Error("wrong last sequence");
        }
        return this.write(key, value, "PUT");
    }

    async update(key: string, value: string, revision: number) {
        this.beforeUpdate?.(key);
        if (this.entries.get(key)?.revision !== revision) {
            throw new Error("wrong last sequence");
        }
        return this.write(key, value, "PUT");
    }

    async delete(key: string) {
        this.write(key, "", "DEL");
    }

    async keys() {
        const live = [...this.entries]
            .filter(([, entry]) => entry.operation === "PUT")
            .map(([key]) => key);
        return (async function* () {
            yield* live;
        })();
    }
}

const asKv = (fake: FakeKv) => async () => fake as unknown as KV;

describe("nextThrottleState (fixed window, as with Redis before)", () => {
    const ttl = 60_000;
    const blockDuration = 60_000;
    const limit = 2;

    it("opens a window on the first hit", () => {
        const { state, record } = nextThrottleState(
            undefined,
            1_000,
            ttl,
            limit,
            blockDuration,
        );
        expect(state).toEqual({
            hits: 1,
            expiresAt: 61_000,
            blockExpiresAt: 0,
        });
        expect(record).toEqual({
            totalHits: 1,
            timeToExpire: 60,
            isBlocked: false,
            timeToBlockExpire: 0,
        });
    });

    it("counts the hits of the window and blocks past the limit", () => {
        let state = nextThrottleState(
            undefined,
            0,
            ttl,
            limit,
            blockDuration,
        ).state;
        state = nextThrottleState(
            state,
            10_000,
            ttl,
            limit,
            blockDuration,
        ).state;
        const third = nextThrottleState(
            state,
            20_000,
            ttl,
            limit,
            blockDuration,
        );
        expect(third.record).toEqual({
            totalHits: 3,
            timeToExpire: 40,
            isBlocked: true,
            timeToBlockExpire: 60,
        });
    });

    it("stays blocked until the block ends, then starts over", () => {
        const blocked = { hits: 3, expiresAt: 60_000, blockExpiresAt: 80_000 };
        expect(
            nextThrottleState(blocked, 70_000, ttl, limit, blockDuration).record
                .isBlocked,
        ).toBe(true);

        const after = nextThrottleState(
            blocked,
            80_000,
            ttl,
            limit,
            blockDuration,
        );
        expect(after.record).toEqual({
            totalHits: 1,
            timeToExpire: 60,
            isBlocked: false,
            timeToBlockExpire: 0,
        });
    });
});

describe("NatsKvThrottlerStorage", () => {
    it("blocks after the limit, the counter being shared in the bucket", async () => {
        const kv = new FakeKv();
        const replicaA = new NatsKvThrottlerStorage(asKv(kv), () => 0);
        const replicaB = new NatsKvThrottlerStorage(asKv(kv), () => 0);

        await replicaA.increment("ip", 60_000, 2, 60_000, "default");
        await replicaB.increment("ip", 60_000, 2, 60_000, "default");
        const third = await replicaA.increment(
            "ip",
            60_000,
            2,
            60_000,
            "default",
        );

        expect(third.totalHits).toBe(3);
        expect(third.isBlocked).toBe(true);
    });

    it("reads again when another replica wrote in between (no lost hit)", async () => {
        const kv = new FakeKv();
        const storage = new NatsKvThrottlerStorage(asKv(kv), () => 0);
        await storage.increment("ip", 60_000, 10, 60_000, "default");

        // the other replica records a hit just before our update
        let interfere = true;
        kv.beforeUpdate = (key) => {
            if (!interfere) return;
            interfere = false;
            const state = JSON.parse(kv.peek(key).value);
            kv.putNow(key, JSON.stringify({ ...state, hits: state.hits + 1 }));
        };

        const record = await storage.increment(
            "ip",
            60_000,
            10,
            60_000,
            "default",
        );
        expect(record.totalHits).toBe(3);
    });

    it("keeps separate counters per key and per throttler", async () => {
        const kv = new FakeKv();
        const storage = new NatsKvThrottlerStorage(asKv(kv), () => 0);
        await storage.increment("ip-1", 60_000, 5, 60_000, "default");
        await storage.increment("ip-1", 60_000, 5, 60_000, "default");

        expect(
            (await storage.increment("ip-2", 60_000, 5, 60_000, "default"))
                .totalHits,
        ).toBe(1);
        expect(
            (await storage.increment("ip-1", 60_000, 5, 60_000, "other"))
                .totalHits,
        ).toBe(1);
    });

    it("opens the bucket again after a failure (NATS not ready yet)", async () => {
        const kv = new FakeKv();
        let calls = 0;
        const storage = new NatsKvThrottlerStorage(async () => {
            calls++;
            if (calls === 1) throw new Error("no JetStream");
            return kv as unknown as KV;
        });

        await expect(
            storage.increment("ip", 60_000, 5, 60_000, "default"),
        ).rejects.toThrow("no JetStream");
        await expect(
            storage.increment("ip", 60_000, 5, 60_000, "default"),
        ).resolves.toMatchObject({ totalHits: 1 });
    });
});

describe("NatsKvStore (Keyv store of the revoked tokens)", () => {
    it("stores, reads and deletes values through Keyv", async () => {
        const store = new NatsKvStore(asKv(new FakeKv()));
        const keyv = new Keyv({ store, namespace: "auth" });

        await keyv.set("blacklist:1:token-id", 1_700_000_000);
        expect(await keyv.get("blacklist:1:token-id")).toBe(1_700_000_000);
        expect(await keyv.get("blacklist:1:other")).toBeUndefined();

        await keyv.delete("blacklist:1:token-id");
        expect(await keyv.get("blacklist:1:token-id")).toBeUndefined();
    });

    it("lets Keyv drop an entry past its own expiry", async () => {
        const store = new NatsKvStore(asKv(new FakeKv()));
        const keyv = new Keyv({ store, namespace: "auth" });

        await keyv.set("blacklist:1:short", 1, 20);
        await new Promise((resolve) => setTimeout(resolve, 40));
        expect(await keyv.get("blacklist:1:short")).toBeUndefined();
    });

    it("encodes the keys (':' is not allowed in NATS KV keys)", async () => {
        const kv = new FakeKv();
        const store = new NatsKvStore(asKv(kv));
        await store.set("auth::blacklist:1:x", "v");

        const keys: string[] = [];
        for await (const key of await kv.keys()) keys.push(key);
        expect(keys).toHaveLength(1);
        expect(keys[0]).toMatch(/^[-\w=]+$/);
    });
});
