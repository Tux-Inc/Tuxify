/*
SPDX-License-Identifier: MIT
File Name: gateway.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Gateway module file for the gateway microservice
Copyright (c) 2023 Tux Inc.
*/

import * as process from "process";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { FlowsModule } from "./flows/flows.module.js";
import { GatewayController } from "./gateway.controller.js";
import { DevtoolsModule } from "@nestjs/devtools-integration";
import { ProvidersModule } from "./providers/providers.module.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { HealthController } from "./health.controller.js";
import { NatsTimeoutInterceptor } from "./nats-timeout.js";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { natsConnection } from "@tuxify/common";

@Module({
    imports: [
        ClientsModule.register([
            {
                name: "NATS_CLIENT",
                transport: Transport.NATS,
                options: {
                    ...natsConnection(),
                },
            },
        ]),
        ConfigModule.forRoot(),
        // Devtools server (port 8000) only when NEST_DEVTOOLS=true: it used to run
        // in production too, whose NODE_ENV was "dev".
        ...(process.env.NEST_DEVTOOLS === "true"
            ? [DevtoolsModule.register({ http: true })]
            : []),
        // Per client IP: 120 requests per minute (webhooks have their own limit).
        ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
        FlowsModule,
        ProvidersModule,
    ],
    controllers: [GatewayController, HealthController],
    providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_INTERCEPTOR, useClass: NatsTimeoutInterceptor },
    ],
})

/* The GatewayModule class is exported as a module in TypeScript. */
export class GatewayModule {}
