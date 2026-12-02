/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: throttler.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration file for Throttler

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import {
    ThrottlerModuleOptions,
    ThrottlerOptions,
    ThrottlerOptionsFactory,
} from "@nestjs/throttler";
import { RedisOptions } from "ioredis";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ThrottlerStorageRedisService } from "@nest-lab/throttler-storage-redis";

/* Rate limit of the HTTP routes: counters in Redis, shared by every replica,
except in development and tests (in memory). */
@Injectable()
export class ThrottlerConfig implements ThrottlerOptionsFactory {
    constructor(private readonly configService: ConfigService) {}

    createThrottlerOptions(): ThrottlerModuleOptions {
        const throttlers = [
            this.configService.get<ThrottlerOptions>("throttler"),
        ];

        return this.configService.get<boolean>("testing")
            ? { throttlers }
            : {
                  throttlers,
                  storage: new ThrottlerStorageRedisService(
                      this.configService.get<RedisOptions>("redis"),
                  ),
              };
    }
}
