/*
SPDX-License-Identifier: MIT
File Name: flows.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for flows controller file
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { FlowsController } from "./flows.controller.js";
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
    ],
    controllers: [FlowsController],
    providers: [
        { provide: FLOW_EVENTS_PUBLISHER, useValue: new FlowEventsPublisher() },
    ],
})

/* The FlowsModule class is exported as a module in TypeScript. */
export class FlowsModule {}
