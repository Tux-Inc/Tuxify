/*
 * SPDX-License-Identifier: MIT
 * File Name: microsoft.module.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { TokensModule } from "./tokens/tokens.module.js";
import { MicrosoftService } from "./microsoft.service.js";
import { ActionsModule } from "./actions/actions.module.js";
import { MicrosoftController } from "./microsoft.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { ReactionsModule } from "./reactions/reactions.module.js";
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
        ReactionsModule,
        ActionsModule,
        TokensModule,
    ],
    controllers: [HealthController, MicrosoftController],
    providers: [MicrosoftService],
})

/* The MicrosoftModule class is exported for use in TypeScript. */
export class MicrosoftModule {}
