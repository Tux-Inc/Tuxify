/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for auth

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import { JwtModule } from "../jwt/jwt.module.js";
import { AuthController } from "./auth.controller.js";
import { UsersModule } from "../users/users.module.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

/* The `@Module` decorator is used to define a module in NestJS. It is a
TypeScript decorator that provides metadata about the module. */
@Module({
    imports: [
        UsersModule,
        JwtModule,
        ClientsModule.register([
            {
                name: "MAILER_SERVICE",
                transport: Transport.NATS,
                options: {
                    ...natsConnection(),
                },
            },
        ]),
    ],
    providers: [AuthService],
    controllers: [AuthController],
})

/* The AuthModule class is exported as a module in TypeScript. */
export class AuthModule {}
