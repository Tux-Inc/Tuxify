/*
SPDX-License-Identifier: MIT
File Name: tokens.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: TokensModule for TokensModule logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { TokensService } from "./tokens.service.js";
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
    ],
    providers: [TokensService],
})
/* The TokensModule class is exported. */
export class TokensModule {}
