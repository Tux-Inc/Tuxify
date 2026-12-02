/*
SPDX-License-Identifier: MIT
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Main file for Google module logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { NestFactory } from "@nestjs/core";
import { GoogleModule } from "./google.module.js";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import {
    RequestIdInterceptor,
    ServiceLogger,
    natsConnection,
    serveHealth,
} from "@tuxify/common";
import { HealthController } from "./health.controller.js";

/**
 * The function creates a microservice using the GoogleModule and NATS transport,
 * and listens for incoming requests.
 */
async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        GoogleModule,
        {
            logger: new ServiceLogger("google"),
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
