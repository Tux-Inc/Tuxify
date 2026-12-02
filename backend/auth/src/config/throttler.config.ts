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
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { openKvBucket } from "@tuxify/common";
import { NatsKvThrottlerStorage } from "../kv/nats-kv-throttler.storage.js";

/** NATS KV bucket of the rate limit counters. */
export const RATE_LIMIT_BUCKET = "auth-rate-limit";

/* Rate limit of the HTTP routes: counters in NATS KV, shared by every
replica, except in the unit tests (in memory). */
@Injectable()
export class ThrottlerConfig implements ThrottlerOptionsFactory {
    constructor(private readonly configService: ConfigService) {}

    createThrottlerOptions(): ThrottlerModuleOptions {
        const throttler = this.configService.get<ThrottlerOptions>("throttler");
        const throttlers = [throttler];

        if (!this.configService.get<boolean>("natsKv")) {
            return { throttlers };
        }

        // a counter is useless once its window and its block are over
        const ttl = Number(throttler.ttl);
        const maxAgeMs = Math.max(ttl, Number(throttler.blockDuration ?? ttl));
        return {
            throttlers,
            storage: new NatsKvThrottlerStorage(() =>
                openKvBucket(RATE_LIMIT_BUCKET, { maxAgeMs }),
            ),
        };
    }
}
