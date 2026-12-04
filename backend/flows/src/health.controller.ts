// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Controller } from "@nestjs/common";
import { MessagePattern } from "@nestjs/microservices";
import { healthSubject, ServiceHealth } from "@tuxify/common";
// type only: mongoose is CommonJS and Node does not see this named export
import type { Connection } from "mongoose";
import { InjectConnection } from "@nestjs/mongoose";

/** Answers the gateway health check (GET /health) over NATS. */
@Controller()
export class HealthController {
    constructor(@InjectConnection() private readonly connection: Connection) {}

    @MessagePattern(healthSubject("flows"))
    async health(): Promise<ServiceHealth> {
        // 1 = connected
        const database = this.connection.readyState === 1 ? "up" : "down";
        return { status: database, details: { database } };
    }
}
