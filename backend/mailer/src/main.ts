/*
SPDX-License-Identifier: MIT
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Main file for mailer wrapper microservice
Copyright (c) 2023 Tux Inc.
*/

import { NestFactory } from "@nestjs/core";
import { MailerWrapperModule } from "./mailer-wrapper.module.js";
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
        MailerWrapperModule,
        {
            snapshot: true,
            logger: new ServiceLogger("mailer"),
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
