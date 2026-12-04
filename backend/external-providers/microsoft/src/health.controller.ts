// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Controller } from "@nestjs/common";
import { MessagePattern } from "@nestjs/microservices";
import { healthSubject, ServiceHealth } from "@tuxify/common";

/** Answers the gateway health check (GET /health) over NATS. */
@Controller()
export class HealthController {
    @MessagePattern(healthSubject("microsoft"))
    async health(): Promise<ServiceHealth> {
        return { status: "up" };
    }
}
