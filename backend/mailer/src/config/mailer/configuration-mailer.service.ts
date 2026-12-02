/*
SPDX-License-Identifier: MIT
File Name: configuration-mailer.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration mailer service file
Copyright (c) 2023 Tux Inc.
*/

import * as process from "process";
import { MailerOptions, MailerOptionsFactory } from "@nestjs-modules/mailer";
import { PugAdapter } from "@nestjs-modules/mailer/dist/adapters/pug.adapter";

/* The ConfigurationMailerService class is responsible for creating mailer options
based on the configuration provided. */
export class ConfigurationMailerService implements MailerOptionsFactory {
    /**
     * The function creates and returns a MailerOptions object with various
     * configuration options for sending emails.
     * @returns The function `createMailerOptions()` returns an object of type
     * `MailerOptions`.
     */
    createMailerOptions(): MailerOptions {
        return {
            transport: {
                host: process.env.NESTSV_MAILER_SMTP_HOST || "smtp.mailgun.org",
                port: parseInt(process.env.NESTSV_MAILER_SMTP_PORT, 10) || 587,
                auth: {
                    user: process.env.NESTSV_MAILER_SMTP_USER || "",
                    pass: process.env.NESTSV_MAILER_SMTP_PASSWORD || "",
                },
            },
            defaults: {
                from: process.env.NESTSV_MAILER_FROM || "",
            },
            template: {
                dir: "./templates",
                adapter: new PugAdapter(),
                options: {
                    strict: true,
                },
            },
        };
    }
}
