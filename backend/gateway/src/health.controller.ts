// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Controller, Get, HttpStatus, Inject, Res } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { catchError, lastValueFrom, of, timeout } from "rxjs";
import { HEALTH_SERVICES, healthSubject, ServiceHealth } from "@tuxify/common";

import { natsRequestTimeout } from "./nats-timeout.js";

/** Per service; always well below the global request timeout, so /health answers. */
const serviceTimeout = (): number =>
    Math.min(2000, Math.floor(natsRequestTimeout() / 2));

/**
 * GET /health: asks every service over NATS (health.<service>), in parallel, with
 * a short timeout. 200 when everything is up, 503 otherwise, with the details.
 */
@Controller("health")
export class HealthController {
    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    @Get()
    async health(@Res({ passthrough: true }) res: any) {
        const results = await Promise.all(
            HEALTH_SERVICES.map(async (service) => {
                const health: ServiceHealth = await lastValueFrom(
                    this.natsClient
                        .send<ServiceHealth>(healthSubject(service), {})
                        .pipe(
                            timeout(serviceTimeout()),
                            catchError(() =>
                                of<ServiceHealth>({ status: "down" }),
                            ),
                        ),
                    { defaultValue: { status: "down" } },
                );
                return [service, health] as const;
            }),
        );
        const services = Object.fromEntries([
            ["gateway", { status: "up" }],
            ...results,
        ]);
        const up = results.every(([, health]) => health.status === "up");
        res.status(up ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
        return { status: up ? "up" : "down", services };
    }
}
