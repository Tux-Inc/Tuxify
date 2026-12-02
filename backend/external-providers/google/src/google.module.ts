/*
SPDX-License-Identifier: MIT
File Name: google.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GoogleModule for GoogleModule logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { GoogleService } from "./google.service";
import { GmailModule } from "./gmail/gmail.module";
import { TokensModule } from "./tokens/tokens.module";
import { GoogleController } from "./google.controller";
import { ActionsModule } from "./actions/actions.module";
import { CalendarModule } from "./calendar/calendar.module";
import { ReactionsModule } from "./reactions/reactions.module";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";
import { HealthController } from "./health.controller";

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
