/*
 * SPDX-License-Identifier: MIT
 * File Name: auth.module.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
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
    providers: [AuthService],
    controllers: [AuthController],
})

/* The AuthModule class is exported as a module in TypeScript. */
export class AuthModule {}
