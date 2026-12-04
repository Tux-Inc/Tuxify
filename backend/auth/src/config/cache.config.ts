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
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CacheModuleOptions, CacheOptionsFactory } from "@nestjs/cache-manager";
import { openKvBucket } from "@tuxify/common";
import { NatsKvStore } from "../kv/nats-kv.store.js";

/** NATS KV bucket of the revoked refresh tokens. */
export const REVOKED_TOKENS_BUCKET = "auth-revoked-tokens";

/* Cache of the revoked refresh tokens: NATS KV (through Keyv), shared by the
replicas, except in the unit tests (in memory). */
@Injectable()
export class CacheConfig implements CacheOptionsFactory {
    constructor(private readonly configService: ConfigService) {}

    createCacheOptions(): CacheModuleOptions {
        const ttl = this.configService.get<number>("jwt.refresh.time") * 1000;

        if (!this.configService.get<boolean>("natsKv")) {
            return { ttl };
        }

        // a revoked token is kept until its own expiry (checked by Keyv); the
        // bucket drops entries older than the longest refresh token lifetime
        const store = new NatsKvStore(() =>
            openKvBucket(REVOKED_TOKENS_BUCKET, { maxAgeMs: ttl }),
        );
        return {
            ttl,
            stores: [new Keyv({ store, namespace: "auth" })],
        };
    }
}
