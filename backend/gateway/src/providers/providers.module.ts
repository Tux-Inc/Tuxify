// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { ProvidersController } from "./providers.controller";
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
    controllers: [ProvidersController],
})

/* The ProvidersModule class is exported as a module in TypeScript. */
export class ProvidersModule {}
