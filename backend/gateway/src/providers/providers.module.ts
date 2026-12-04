/*
SPDX-License-Identifier: MIT
File Name: providers.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for providers controller file
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { ProvidersController } from "./providers.controller.js";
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
    controllers: [ProvidersController],
})

/* The ProvidersModule class is exported as a module in TypeScript. */
export class ProvidersModule {}
