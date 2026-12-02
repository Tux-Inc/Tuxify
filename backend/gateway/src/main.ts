// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { configureApp } from "./app.setup";
import { GatewayModule } from "./gateway.module";

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(
        GatewayModule,
        {
            // dependency graph for Nest Devtools, kept in memory: only when asked for
            snapshot: process.env.NEST_DEVTOOLS === "true",
        },
    );
    configureApp(app);
    await app.listen(3000);
}

bootstrap();
