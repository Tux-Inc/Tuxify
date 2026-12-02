/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: users.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for users

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { UsersService } from "./users.service.js";
import { MikroOrmModule } from "@mikro-orm/nestjs";
import { UserEntity } from "./entities/user.entity.js";
import { UsersController } from "./users.controller.js";
import { OAuthProviderEntity } from "./entities/oauth-provider.entity.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

@Module({
    imports: [
        MikroOrmModule.forFeature([UserEntity, OAuthProviderEntity]),
        // user.deleted: the other services delete the data of the user
        ClientsModule.register([
            {
                name: "NATS_CLIENT",
                transport: Transport.NATS,
                options: { ...natsConnection() },
            },
        ]),
    ],
    providers: [UsersService],
    exports: [UsersService],
    controllers: [UsersController],
})
/* The UsersModule class is exported as a module in TypeScript. */
export class UsersModule {}
