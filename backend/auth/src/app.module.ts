/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for auth

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { config } from "./config/index.js";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AppService } from "./app.service.js";
import { JwtModule } from "./jwt/jwt.module.js";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module.js";
import { UsersModule } from "./users/users.module.js";
import { MikroOrmModule } from "@mikro-orm/nestjs";
import { CacheConfig } from "./config/cache.config.js";
import { CacheModule } from "@nestjs/cache-manager";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthGuard } from "./auth/guards/auth.guard.js";
import { CommonModule } from "./common/common.module.js";
import { Oauth2Module } from "./oauth2/oauth2.module.js";
import { validationSchema } from "./config/config.schema.js";
import { MikroOrmConfig } from "./config/mikroorm.config.js";
import { ThrottlerConfig } from "./config/throttler.config.js";
import { HealthController } from "./health.controller.js";

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validationSchema,
            load: [config],
        }),
        MikroOrmModule.forRootAsync({
            imports: [ConfigModule],
            useClass: MikroOrmConfig,
        }),
        CacheModule.registerAsync({
            isGlobal: true,
            imports: [ConfigModule],
            useClass: CacheConfig,
        }),
        ThrottlerModule.forRootAsync({
            imports: [ConfigModule],
            useClass: ThrottlerConfig,
        }),
        CommonModule,
        UsersModule,
        AuthModule,
        JwtModule,
        Oauth2Module,
    ],
    controllers: [HealthController],
    providers: [
        AppService,
        {
            provide: APP_GUARD,
            useClass: AuthGuard,
        },
    ],
})
/* The AppModule class is exported and serves as the main module for the
application. */
export class AppModule {}
