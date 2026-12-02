/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: mikroorm.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration file for MikroORM

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import {
    MikroOrmModuleOptions,
    MikroOrmOptionsFactory,
} from "@mikro-orm/nestjs";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

/* The MikroOrmConfig class is an Injectable class that implements the
MikroOrmOptionsFactory interface and is responsible for creating MikroORM
options based on the configuration provided by the ConfigService. */
@Injectable()
export class MikroOrmConfig implements MikroOrmOptionsFactory {
    constructor(private readonly configService: ConfigService) {}

    public createMikroOrmOptions(): MikroOrmModuleOptions {
        return this.configService.get<MikroOrmModuleOptions>("db");
    }
}
