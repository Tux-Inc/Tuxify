/*
SPDX-License-Identifier: MIT
File Name: google.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GoogleModule for GoogleModule logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { GoogleService } from "./google.service.js";
import { GmailModule } from "./gmail/gmail.module.js";
import { TokensModule } from "./tokens/tokens.module.js";
import { GoogleController } from "./google.controller.js";
import { ActionsModule } from "./actions/actions.module.js";
import { CalendarModule } from "./calendar/calendar.module.js";
import { ReactionsModule } from "./reactions/reactions.module.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";
import { HealthController } from "./health.controller.js";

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
        AuthModule,
        ActionsModule,
        ReactionsModule,
        GmailModule,
        TokensModule,
        CalendarModule,
    ],
    controllers: [HealthController, GoogleController],
    providers: [GoogleService],
})
/* The GoogleModule class is exported for use in TypeScript. */
export class GoogleModule {}
