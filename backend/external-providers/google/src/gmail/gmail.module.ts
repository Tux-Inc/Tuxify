/*
SPDX-License-Identifier: MIT
File Name: gmail.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GmailModule for GmailModule logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { GmailService } from "./gmail.service.js";
import { ScheduleModule } from "@nestjs/schedule";
import { GmailController } from "./gmail.controller.js";
import { TokensService } from "../tokens/tokens.service.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

@Module({
    imports: [
        HttpModule,
        ScheduleModule.forRoot(),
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
    providers: [GmailService, TokensService],
    controllers: [GmailController],
    // single instance shared with the reactions (its daily cron job must only
    // be registered once)
    exports: [GmailService],
})
/* The GmailModule class is exported for use in TypeScript. */
export class GmailModule {}
