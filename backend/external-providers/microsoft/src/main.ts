/*
 * SPDX-License-Identifier: MIT
 * File Name: main.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { NestFactory } from "@nestjs/core";
import { MicrosoftModule } from "./microsoft.module.js";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import {
    RequestIdInterceptor,
    ServiceLogger,
    natsConnection,
    serveHealth,
} from "@tuxify/common";
import { HealthController } from "./health.controller.js";

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        MicrosoftModule,
        {
            logger: new ServiceLogger("microsoft"),
            transport: Transport.NATS,
            options: {
                ...natsConnection(),
            },
        },
    );
    app.useGlobalInterceptors(new RequestIdInterceptor());
    await app.listen();
    // HTTP probe for Kubernetes (HEALTH_PORT, 3000): same result as health.<service>
    serveHealth(() => app.get(HealthController).health());
}

bootstrap();
