// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
