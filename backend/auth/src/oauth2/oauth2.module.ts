// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { JwtModule } from "../jwt/jwt.module";
import { Oauth2Service } from "./oauth2.service";
import { UsersModule } from "../users/users.module";
import { Oauth2Controller } from "./oauth2.controller";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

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
    providers: [Oauth2Service],
})

/* The Oauth2Module class is exported for use in a TypeScript module. */
export class Oauth2Module {}
