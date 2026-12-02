/*
SPDX-License-Identifier: MIT
File Name: reactions.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: ReactionsModule for ReactionsModule logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { GmailModule } from "../gmail/gmail.module.js";
import { ReactionsService } from "./reactions.service.js";
import { TokensService } from "../tokens/tokens.service.js";
import { ReactionsController } from "./reactions.controller.js";
import { CalendarService } from "../calendar/calendar.service.js";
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
        GmailModule,
    ],
    controllers: [ReactionsController],
    providers: [ReactionsService, CalendarService, TokensService],
})
/* The ReactionsModule class is exported. */
export class ReactionsModule {}
