// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Controller, Get, Res } from "@nestjs/common";
import { MessagePattern } from "@nestjs/microservices";
import { healthStatusCode, healthSubject, ServiceHealth } from "@tuxify/common";
import { DataSource } from "typeorm";

/**
 * Health of the service: over NATS for the gateway (GET /health), and over
 * HTTP (GET /health on its own port) for the Kubernetes probes.
 */
@Controller()
export class HealthController {
    constructor(private readonly dataSource: DataSource) {}

    @MessagePattern(healthSubject("providers"))
    async health(): Promise<ServiceHealth> {
        try {
            await this.dataSource.query("SELECT 1");
            return { status: "up", details: { database: "up" } };
        } catch {
            return { status: "down", details: { database: "down" } };
        }
    }

    @Get("health")
    async httpHealth(
        @Res({ passthrough: true }) res: { status(code: number): unknown },
    ): Promise<ServiceHealth> {
        const health = await this.health();
        res.status(healthStatusCode(health));
        return health;
    }
}
