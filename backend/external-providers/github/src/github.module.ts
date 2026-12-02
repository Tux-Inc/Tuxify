/*
SPDX-License-Identifier: MIT
File Name: github.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for github external provider
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { GithubService } from "./github.service.js";
import { TokensModule } from "./tokens/tokens.module.js";
import { GithubController } from "./github.controller.js";
import { ActionsModule } from "./actions/actions.module.js";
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
        TokensModule,
        ReactionsModule,
        ActionsModule,
    ],
    controllers: [HealthController, GithubController],
    providers: [GithubService],
})
/* The GithubModule class is a module in TypeScript. */
export class GithubModule {}
