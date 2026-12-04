/*
SPDX-License-Identifier: MIT
File Name: reactions.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for reactions

Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { ReactionsService } from "./reactions.service.js";
import { TokensService } from "../tokens/tokens.service.js";
import { ReactionsController } from "./reactions.controller.js";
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
    controllers: [ReactionsController],
    providers: [ReactionsService, TokensService],
})

/* The ReactionsModule class is exported. */
export class ReactionsModule {}
