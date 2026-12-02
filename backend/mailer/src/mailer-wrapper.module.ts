/*
SPDX-License-Identifier: MIT
File Name: mailer-wrapper.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for mailer wrapper file
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { MailerModule } from "@nestjs-modules/mailer";
import { DevtoolsModule } from "@nestjs/devtools-integration";
import { MailerWrapperController } from "./mailer-wrapper.controller.js";
import { ConfigurationMailerService } from "./config/mailer/configuration-mailer.service.js";
import { HealthController } from "./health.controller.js";

@Module({
    imports: [
        MailerModule.forRootAsync({
            useClass: ConfigurationMailerService,
        }),
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        DevtoolsModule.register({
            http: process.env.NODE_ENV !== "production",
        }),
    ],
    controllers: [HealthController, MailerWrapperController],
})

/* The MailerWrapperModule class is exported as a module in TypeScript. */
export class MailerWrapperModule {}
