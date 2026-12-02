/*
SPDX-License-Identifier: MIT
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Main file for mailer wrapper microservice
Copyright (c) 2023 Tux Inc.
*/

import { NestFactory } from "@nestjs/core";
import { MailerWrapperModule } from "./mailer-wrapper.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import {
    RequestIdInterceptor,
    ServiceLogger,
    natsConnection,
} from "@tuxify/common";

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
}

bootstrap();
