// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { FlowsController } from "./flows.controller";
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
    ],
    controllers: [FlowsController],
})

/* The FlowsModule class is exported as a module in TypeScript. */
export class FlowsModule {}
