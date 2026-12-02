/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: redis-url-parser.util.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Redis url parser util

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { RedisOptions } from "ioredis";

/**
 * The `redisUrlParser` function parses a Redis connection URL and returns the
 * RedisOptions object containing the host, port, and password (if provided).
 * @param {string} url - The `url` parameter is a string that represents the Redis
 * connection URL.
 * @returns The function `redisUrlParser` returns an object of type
 * `RedisOptions`.
 */
export const redisUrlParser = (url: string): RedisOptions => {
    if (url.includes("://:")) {
        const arr = url.split("://:")[1].split("@");
        const secondArr = arr[1].split(":");

        return {
            password: arr[0],
            host: secondArr[0],
            port: parseInt(secondArr[1], 10),
        };
    }

    const connectionString = url.split("://")[1];
    const arr = connectionString.split(":");
    return {
        host: arr[0],
        port: parseInt(arr[1], 10),
    };
};
