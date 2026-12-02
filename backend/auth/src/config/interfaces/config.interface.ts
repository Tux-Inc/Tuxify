/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: config.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Config interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { RedisOptions } from "ioredis";
import { IJwt } from "./jwt.interface.js";
import { IOAuth2 } from "./oauth2.interface.js";
import { ThrottlerOptions } from "@nestjs/throttler";
import { IEmailConfig } from "./email-config.interface.js";
import { MikroOrmModuleOptions } from "@mikro-orm/nestjs";

/* The `export interface IConfig` is defining an interface in TypeScript. An
interface is a way to define the structure of an object. In this case, the
`IConfig` interface is defining the structure of a configuration object. */
export interface IConfig {
    readonly id: string;
    readonly url: string;
    readonly port: number;
    readonly domain: string;
    readonly db: MikroOrmModuleOptions;
    readonly redis: RedisOptions;
    readonly jwt: IJwt;
    readonly emailService: IEmailConfig;
    readonly throttler: ThrottlerOptions;
    readonly testing: boolean;
    readonly oauth2: IOAuth2;
}
