// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { Controller, Get, Res } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { MessagePattern } from "@nestjs/microservices";
import { healthStatusCode, healthSubject, ServiceHealth } from "@tuxify/common";
import { Public } from "./auth/decorators/public.decorator.js";
import { MikroORM } from "@mikro-orm/core";

/**
 * Health of the service: over NATS for the gateway (GET /health), and over
 * HTTP (GET /api/auth/health) for the Kubernetes probes.
 */
@Controller()
export class HealthController {
    constructor(private readonly orm: MikroORM) {}

    @MessagePattern(healthSubject("auth"))
    async health(): Promise<ServiceHealth> {
        const database = (await this.orm.isConnected()) ? "up" : "down";
        return { status: database, details: { database } };
    }

    @Public()
    @Get("api/auth/health")
    async httpHealth(
        @Res({ passthrough: true }) reply: FastifyReply,
    ): Promise<ServiceHealth> {
        const health = await this.health();
        reply.status(healthStatusCode(health));
        return health;
    }
}
