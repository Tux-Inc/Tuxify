// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { createServer, type Server } from "node:http";

/** Services that answer `health.<name>` over NATS (aggregated by GET /health on the gateway). */
export const HEALTH_SERVICES = [
    "auth",
    "flows",
    "providers",
    "mailer",
    "google",
    "github",
    "microsoft",
] as const;
export type HealthServiceName = (typeof HEALTH_SERVICES)[number];

export interface ServiceHealth {
    status: "up" | "down";
    /** Optional details per dependency, e.g. { database: "up" }. */
    details?: Record<string, "up" | "down">;
}

export const healthSubject = (service: HealthServiceName): string =>
    `health.${service}`;

/** HTTP status for a health result: 200 when up, 503 otherwise. */
export const healthStatusCode = (health: ServiceHealth): number =>
    health.status === "up" ? 200 : 503;

/**
 * Minimal HTTP endpoint for the services that only listen to NATS, so that
 * Kubernetes can probe them: GET /health answers the same result as
 * health.<service> (200 when up, 503 otherwise). Port: HEALTH_PORT (3000).
 */
export function serveHealth(
    check: () => Promise<ServiceHealth>,
    port = Number(process.env.HEALTH_PORT) || 3000,
): Server {
    const server = createServer(async (req, res) => {
        if (req.method !== "GET" || req.url?.split("?")[0] !== "/health") {
            res.writeHead(404).end();
            return;
        }
        let health: ServiceHealth;
        try {
            health = await check();
        } catch {
            health = { status: "down" };
        }
        res.writeHead(healthStatusCode(health), {
            "content-type": "application/json",
        }).end(JSON.stringify(health));
    });
    return server.listen(port);
}

/**
 * TRUST_PROXY: number of proxies in front of the service ("1" behind
 * Traefik), "true", or a list of addresses, so that the client IP (rate
 * limits, logs) is read from X-Forwarded-For. Unset: proxies not trusted.
 */
export function trustProxySetting(
    value = process.env.TRUST_PROXY,
): boolean | number | string | undefined {
    if (!value) return undefined;
    if (/^\d+$/.test(value)) return Number(value);
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
}
