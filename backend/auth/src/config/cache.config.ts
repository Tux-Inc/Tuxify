/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: cache.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Cache configuration file

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { Keyv } from "keyv";
import KeyvRedis from "@keyv/redis";
import { RedisOptions } from "ioredis";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CacheModuleOptions, CacheOptionsFactory } from "@nestjs/cache-manager";

/* Cache of the revoked refresh tokens: Redis (through Keyv), except in
development and tests (in memory). */
@Injectable()
export class CacheConfig implements CacheOptionsFactory {
    constructor(private readonly configService: ConfigService) {}

    createCacheOptions(): CacheModuleOptions {
        const ttl = this.configService.get<number>("jwt.refresh.time") * 1000;

        if (this.configService.get<boolean>("testing")) {
            return { ttl };
        }

        const { host, port, password } =
            this.configService.get<RedisOptions>("redis");
        return {
            ttl,
            stores: [
                new Keyv({
                    store: new KeyvRedis({ socket: { host, port }, password }),
                    namespace: "auth",
                }),
            ],
        };
    }
}
