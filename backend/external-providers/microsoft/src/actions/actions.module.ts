/*
 * SPDX-License-Identifier: MIT
 * File Name: actions.module.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { ScheduleModule } from "@nestjs/schedule";
import { ActionsService } from "./actions.service.js";
import { TokensService } from "../tokens/tokens.service.js";
import { ActionsController } from "./actions.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { ReactionsService } from "../reactions/reactions.service.js";
import {
    FLOW_EVENTS_PUBLISHER,
    FlowEventsPublisher,
    natsConnection,
} from "@tuxify/common";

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
        ScheduleModule.forRoot(),
    ],
    controllers: [ActionsController],
    providers: [
        ActionsService,
        { provide: FLOW_EVENTS_PUBLISHER, useValue: new FlowEventsPublisher() },
        ReactionsService,
        TokensService,
    ],
})

/* The ActionsModule class is exported for use in TypeScript. */
export class ActionsModule {}
