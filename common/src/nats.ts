// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/**
 * Connection options of the NATS transport, shared by every service.
 * NATS_TOKEN authenticates the service to the NATS server, which only accepts
 * clients that know it: without it, any process that can reach NATS could call
 * internal subjects (provider tokens, reactions on behalf of any user...).
 */
export function natsConnection(): { servers: string[]; token?: string } {
    const token = process.env.NATS_TOKEN;
    return {
        servers: [process.env.NATS_SERVER_URL || "nats://localhost:4222"],
        ...(token ? { token } : {}),
    };
}
