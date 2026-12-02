/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for auth

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { config } from "./config";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AppService } from "./app.service";
import { JwtModule } from "./jwt/jwt.module";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { MikroOrmModule } from "@mikro-orm/nestjs";
import { CacheConfig } from "./config/cache.config";
import { CacheModule } from "@nestjs/cache-manager";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthGuard } from "./auth/guards/auth.guard";
import { CommonModule } from "./common/common.module";
import { Oauth2Module } from "./oauth2/oauth2.module";
import { validationSchema } from "./config/config.schema";
import { MikroOrmConfig } from "./config/mikroorm.config";
import { ThrottlerConfig } from "./config/throttler.config";
import { HealthController } from "./health.controller";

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
