// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Controller } from "@nestjs/common";
import { MessagePattern } from "@nestjs/microservices";
import { healthSubject, ServiceHealth } from "@tuxify/common";
import { DataSource } from "typeorm";

/** Answers the gateway health check (GET /health) over NATS. */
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
}
