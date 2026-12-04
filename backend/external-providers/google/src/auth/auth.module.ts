/*
SPDX-License-Identifier: MIT
File Name: auth.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Auth module for Auth module definition and configuration
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { AuthService } from "./auth.service.js";
import { AuthController } from "./auth.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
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
        HttpModule,
    ],
    controllers: [AuthController],
    providers: [AuthService],
})
/* The AuthModule class is exported as a module in TypeScript. */
export class AuthModule {}
