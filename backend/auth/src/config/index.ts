/*
File Name: index.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration file for the auth module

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

import { join } from "path";
import { loadKey } from "./utils/load-key.util";
import { LoadStrategy } from "@mikro-orm/core";
import { IConfig } from "./interfaces/config.interface";
import { isUndefined } from "../common/utils/validation.util";
import { redisUrlParser } from "./utils/redis-url-parser.util";
import { defineConfig as definePGConfig } from "@mikro-orm/postgresql";

/**
 * The `config` function returns a configuration object with various properties
 * and values based on environment variables.
 * @returns The `config()` function returns an object of type `IConfig`.
 */
/**
 * In-memory SQLite database for the tests (AUTH_DB_DRIVER=sqlite). The driver is
 * a dev dependency, loaded only here so that production images never need it.
 */
function sqliteTestConfig(options: Record<string, unknown>) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { defineConfig } = require("@mikro-orm/libsql");
    return defineConfig({ ...options, dbName: ":memory:" });
}

export function config(): IConfig {
    const keysDir = join(__dirname, "..", "..", "keys");
    const publicKey = loadKey(
        "JWT_ACCESS_PUBLIC_KEY",
        join(keysDir, "public.key"),
    );
    const privateKey = loadKey(
        "JWT_ACCESS_PRIVATE_KEY",
        join(keysDir, "private.key"),
    );
    const testing = process.env.NODE_ENV !== "production";
    const dbOptions = {
        entities: ["dist/**/*.entity.js", "dist/**/*.embeddable.js"],
        entitiesTs: ["src/**/*.entity.ts", "src/**/*.embeddable.ts"],
        loadStrategy: LoadStrategy.JOINED,
        // The global EntityManager keeps every loaded entity forever (memory leak):
        // only the tests, which call services outside of a request, may use it.
        allowGlobalContext: process.env.NODE_ENV === "test",
        // The schema comes from the migrations in src/migrations, applied at start.
        migrations: {
            path: "dist/migrations",
            pathTs: "src/migrations",
            glob: "!(*.d).{js,ts}",
            transactional: true,
            allOrNothing: true,
            snapshot: false,
        },
    };

    return {
        id: process.env.NESTSV_AUTH_ID,
        url: process.env.NESTSV_AUTH_URL,
        port: parseInt(process.env.NESTSV_AUTH_PORT, 10),
        domain: process.env.NESTSV_AUTH_DOMAIN,
        jwt: {
            access: {
                privateKey,
                publicKey,
                time: parseInt(process.env.JWT_ACCESS_TIME, 10),
            },
            confirmation: {
                secret: process.env.JWT_CONFIRMATION_SECRET,
                time: parseInt(process.env.JWT_CONFIRMATION_TIME, 10),
            },
            resetPassword: {
                secret: process.env.JWT_RESET_PASSWORD_SECRET,
                time: parseInt(process.env.JWT_RESET_PASSWORD_TIME, 10),
            },
            refresh: {
                secret: process.env.JWT_REFRESH_SECRET,
                time: parseInt(process.env.JWT_REFRESH_TIME, 10),
            },
        },
        emailService: {
            host: process.env.EMAIL_HOST,
            port: parseInt(process.env.EMAIL_PORT, 10),
            secure: process.env.EMAIL_SECURE === "true",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD,
            },
        },
        db:
            process.env.AUTH_DB_DRIVER === "sqlite"
                ? sqliteTestConfig(dbOptions)
                : definePGConfig({
                      ...dbOptions,
                      password: process.env.POSTGRES_PASSWORD,
                      user: process.env.POSTGRES_USER,
                      host: process.env.POSTGRES_HOST,
                      port: parseInt(process.env.POSTGRES_PORT, 10),
                      dbName: process.env.POSTGRES_DB,
                      schema: process.env.POSTGRES_DB,
                  }),
        redis: {
            ...redisUrlParser(process.env.REDIS_HOST),
            ...(process.env.REDIS_PASSWORD
                ? { password: process.env.REDIS_PASSWORD }
                : {}),
        },
        throttler: {
            // NESTSV_AUTH_THROTTLE_TTL is in seconds, the throttler counts in ms
            ttl: parseInt(process.env.NESTSV_AUTH_THROTTLE_TTL, 10) * 1000,
            limit: parseInt(process.env.NESTSV_AUTH_THROTTLE_LIMIT, 10),
        },
        testing,
        oauth2: {
            microsoft:
                isUndefined(process.env.MICROSOFT_CLIENT_ID) ||
                isUndefined(process.env.MICROSOFT_CLIENT_SECRET)
                    ? null
                    : {
                          id: process.env.MICROSOFT_CLIENT_ID,
                          secret: process.env.MICROSOFT_CLIENT_SECRET,
                      },
            google:
                isUndefined(process.env.GOOGLE_CLIENT_ID) ||
                isUndefined(process.env.GOOGLE_CLIENT_SECRET)
                    ? null
                    : {
                          id: process.env.GOOGLE_CLIENT_ID,
                          secret: process.env.GOOGLE_CLIENT_SECRET,
                      },
            facebook:
                isUndefined(process.env.FACEBOOK_CLIENT_ID) ||
                isUndefined(process.env.FACEBOOK_CLIENT_SECRET)
                    ? null
                    : {
                          id: process.env.FACEBOOK_CLIENT_ID,
                          secret: process.env.FACEBOOK_CLIENT_SECRET,
                      },
            github:
                isUndefined(process.env.GH_CLIENT_ID) ||
                isUndefined(process.env.GH_CLIENT_SECRET)
                    ? null
                    : {
                          id: process.env.GH_CLIENT_ID,
                          secret: process.env.GH_CLIENT_SECRET,
                      },
        },
    };
}
