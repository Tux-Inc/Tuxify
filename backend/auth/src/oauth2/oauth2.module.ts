/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth2.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for oauth2

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { JwtModule } from "../jwt/jwt.module.js";
import { Oauth2Service } from "./oauth2.service.js";
import { UsersModule } from "../users/users.module.js";
import { Oauth2Controller } from "./oauth2.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection, openKvBucket } from "@tuxify/common";
import { ConfigService } from "@nestjs/config";
import {
    APP_EXCHANGE_STORE,
    APP_EXCHANGE_TTL_MS,
    MemoryAppExchangeStore,
    NatsKvAppExchangeStore,
} from "./app-exchange.js";
import { AppleSignIn, type AppleConfig } from "./apple.js";
import { APPLE_SIGN_IN } from "./oauth2.controller.js";

/** NATS KV bucket of the one-time codes of the mobile app logins. */
export const APP_EXCHANGE_BUCKET = "auth-oauth-exchange";

@Module({
    imports: [
        UsersModule,
        JwtModule,
        HttpModule.register({
            timeout: 5000,
            maxRedirects: 5,
        }),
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
    controllers: [Oauth2Controller],
    providers: [
        Oauth2Service,
        {
            // null unless the four APPLE_* variables are set
            provide: APPLE_SIGN_IN,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const apple = config.get<AppleConfig | null>("oauth2.apple");
                return apple
                    ? new AppleSignIn(
                          apple,
                          `${config.get<string>("url")}/api/auth/ext/apple/callback`,
                      )
                    : null;
            },
        },
        {
            // shared by the replicas in NATS KV; in memory for the unit tests
            provide: APP_EXCHANGE_STORE,
            inject: [ConfigService],
            useFactory: (config: ConfigService) =>
                config.get<boolean>("natsKv")
                    ? new NatsKvAppExchangeStore(() =>
                          openKvBucket(APP_EXCHANGE_BUCKET, {
                              maxAgeMs: APP_EXCHANGE_TTL_MS,
                          }),
                      )
                    : new MemoryAppExchangeStore(),
        },
    ],
})

/* The Oauth2Module class is exported for use in a TypeScript module. */
export class Oauth2Module {}
