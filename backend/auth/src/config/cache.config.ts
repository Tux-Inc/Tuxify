/*
File Name: cache.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Cache configuration file

Copyright (c) 2023 Tux Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the 'Software'), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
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
