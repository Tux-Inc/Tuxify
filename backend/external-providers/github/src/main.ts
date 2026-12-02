/*
SPDX-License-Identifier: MIT
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Main file for the Github microservice
Copyright (c) 2023 Tux Inc.
*/

import { NestFactory } from "@nestjs/core";
import { GithubModule } from "./github.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import {
    RequestIdInterceptor,
    ServiceLogger,
    natsConnection,
} from "@tuxify/common";

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        GithubModule,
        {
            logger: new ServiceLogger("github"),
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
