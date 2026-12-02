// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Kvm, type KV } from "@nats-io/kv";
import { jetStreamConnection } from "./jetstream.js";

/**
 * NATS KV (JetStream key-value buckets): shared state of the services, in
 * place of Redis. The NATS server must run with JetStream (--jetstream).
 */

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
    const kvm = new Kvm(await jetStreamConnection());
    return kvm.create(name, { history: 1, ttl: maxAgeMs });
}

/**
 * KV keys only allow letters, digits and - / _ = . : this encodes any string
 * (base64url) into a valid key.
 */
export function kvKey(value: string): string {
    return Buffer.from(value, "utf8").toString("base64url");
}
