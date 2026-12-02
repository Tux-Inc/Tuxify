// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { ReactionsService } from "./reactions.service";
import { TokensService } from "../tokens/tokens.service";
import { ReactionsController } from "./reactions.controller";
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
        HttpModule,
    ],
    providers: [ReactionsService, TokensService],
    controllers: [ReactionsController],
})
/* The ReactionsModule class is exported. */
export class ReactionsModule {}
