// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { connect, type NatsConnection } from "@nats-io/transport-node";
import { natsConnection } from "./nats.js";

/**
 * Connection used for JetStream (streams, KV buckets): NestJS's NATS
 * transport only does core NATS, so the services open this one beside it.
 */

let connection: Promise<NatsConnection> | undefined;

/** One JetStream connection per process, opened on first use. */
export function jetStreamConnection(): Promise<NatsConnection> {
    if (!connection) {
        const { servers, token } = natsConnection();
        connection = connect({
            servers,
            ...(token ? { token } : {}),
            name: "jetstream",
        }).catch((error: unknown) => {
            connection = undefined; // retry on the next call
            throw error;
        });
    }
    return connection;
}

/** Closes the JetStream connection (application shutdown). */
export async function closeJetStreamConnection(): Promise<void> {
    const current = connection;
    connection = undefined;
    if (current) {
        await (await current).drain().catch(() => undefined);
    }
}
