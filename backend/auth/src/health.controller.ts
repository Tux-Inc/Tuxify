// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { Controller } from "@nestjs/common";
import { MessagePattern } from "@nestjs/microservices";
import { healthSubject, ServiceHealth } from "@tuxify/common";
import { MikroORM } from "@mikro-orm/core";

/** Answers the gateway health check (GET /health) over NATS. */
@Controller()
export class HealthController {
    constructor(private readonly orm: MikroORM) {}

    @MessagePattern(healthSubject("auth"))
    async health(): Promise<ServiceHealth> {
        const database = (await this.orm.isConnected()) ? "up" : "down";
        return { status: database, details: { database } };
    }
}
