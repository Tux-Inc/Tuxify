/*
SPDX-License-Identifier: MIT
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Main file for gateway module
Copyright (c) 2023 Tux Inc.
*/

import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { configureApp } from "./app.setup.js";
import { GatewayModule } from "./gateway.module.js";
import { ServiceLogger } from "@tuxify/common";

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(
        GatewayModule,
        {
            logger: new ServiceLogger("gateway"),
            // dependency graph for Nest Devtools, kept in memory: only when asked for
            snapshot: process.env.NEST_DEVTOOLS === "true",
        },
    );
    configureApp(app);
    await app.listen(3000);
}

bootstrap();
