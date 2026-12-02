/*
SPDX-License-Identifier: MIT
File Name: flows.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for flows service file
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { FlowsService } from "./flows.service.js";
import { MongooseModule } from "@nestjs/mongoose";
import { mongoUri } from "./mongo-uri.js";
import { FlowsController } from "./flows.controller.js";
import { Flow, FlowSchema } from "./schemas/flow.schema.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";
import { HealthController } from "./health.controller.js";
import { FlowRunner } from "./runs/flow-runner.service.js";
import { FlowRunsService } from "./runs/flow-runs.service.js";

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
        MongooseModule.forRoot(mongoUri()),
        MongooseModule.forFeature([{ name: Flow.name, schema: FlowSchema }]),
    ],
    controllers: [HealthController, FlowsController],
    providers: [FlowsService, FlowRunner, FlowRunsService],
})

/* The FlowsModule class is exported as a module in TypeScript. */
export class FlowsModule {}
