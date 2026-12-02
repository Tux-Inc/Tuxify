// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { connect, type NatsConnection } from "@nats-io/transport-node";
import { Kvm, type KV } from "@nats-io/kv";
import { natsConnection } from "./nats.js";

/**
 * NATS KV (JetStream key-value buckets): shared state of the services, in
 * place of Redis. The NATS server must run with JetStream (--jetstream).
 */

let connection: Promise<NatsConnection> | undefined;

/** One NATS connection per process for the KV buckets, opened on first use. */
function kvConnection(): Promise<NatsConnection> {
    if (!connection) {
        const { servers, token } = natsConnection();
        connection = connect({
            servers,
            ...(token ? { token } : {}),
            name: "kv",
        }).catch((error: unknown) => {
            connection = undefined; // retry on the next call
            throw error;
        });
    }
    return connection;
}

export interface KvBucketOptions {
    /** Entries older than this are removed by the server (0: kept forever). */
    maxAgeMs: number;
}

/**
 * Opens a KV bucket, creating it if needed. An existing bucket is used as is
 * (its settings are not changed).
 */
export async function openKvBucket(
    name: string,
    { maxAgeMs }: KvBucketOptions,
): Promise<KV> {
    const kvm = new Kvm(await kvConnection());
    return kvm.create(name, { history: 1, ttl: maxAgeMs });
}

/** Closes the KV connection (application shutdown). */
export async function closeKvConnection(): Promise<void> {
    const current = connection;
    connection = undefined;
    if (current) {
        await (await current).drain().catch(() => undefined);
    }
}

/**
 * KV keys only allow letters, digits and - / _ = . : this encodes any string
 * (base64url) into a valid key.
 */
export function kvKey(value: string): string {
    return Buffer.from(value, "utf8").toString("base64url");
}
