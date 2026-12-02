/*
SPDX-License-Identifier: MIT
File Name: calendar.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Calendar module for Calendar module logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { CalendarService } from "./calendar.service.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { TokensService } from "../tokens/tokens.service.js";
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
    providers: [CalendarService, TokensService],
})
/* The CalendarModule class is exported as a module in TypeScript. */
export class CalendarModule {}
