/*
SPDX-License-Identifier: MIT
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: The main.ts file is the entry point of the providers microservice.
Copyright (c) 2023 Tux Inc.
*/

import { NestFactory } from "@nestjs/core";
import { ProvidersModule } from "./providers.module.js";
import { ServiceLogger, connectNatsMicroservice } from "@tuxify/common";

/**
 * The function sets up a NestJS application with a microservice using NATS as the
 * transport and listens on a specified port.
 */
async function bootstrap() {
    const app = await NestFactory.create(ProvidersModule, {
        logger: new ServiceLogger("providers"),
    });
    // NATS microservice, with the correlation id of the incoming messages
    connectNatsMicroservice(app);
    await app.startAllMicroservices();
    await app.listen(process.env.NESTSV_PROVIDERS_PORT || 3000);
}

bootstrap();
