// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { CalendarService } from "./calendar.service";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { TokensService } from "../tokens/tokens.service";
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
