/*
SPDX-License-Identifier: MIT
File Name: actions.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Actions module for Actions module definition and configuration
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { ActionsService } from "./actions.service.js";
import { HttpModule } from "@nestjs/axios";
import { TokensService } from "../tokens/tokens.service.js";
import { ActionsController } from "./actions.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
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
    ],
    controllers: [ActionsController],
    providers: [
        ActionsService,
        { provide: FLOW_EVENTS_PUBLISHER, useValue: new FlowEventsPublisher() },
        TokensService,
    ],
})
/* The ActionsModule class is exported for use in TypeScript. */
export class ActionsModule {}
