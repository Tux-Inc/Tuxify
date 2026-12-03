/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: index.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration file for the auth module

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { createRequire } from "node:module";
import { join } from "path";
import { UserEntity } from "../users/entities/user.entity.js";
import { OAuthProviderEntity } from "../users/entities/oauth-provider.entity.js";
import { CredentialsEmbeddable } from "../users/embeddables/credentials.embeddable.js";
import { loadKey } from "./utils/load-key.util.js";
import { LoadStrategy } from "@mikro-orm/core";
import { ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import { Migrator } from "@mikro-orm/migrations";
import { IConfig } from "./interfaces/config.interface.js";
import { isUndefined } from "../common/utils/validation.util.js";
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
    const require = createRequire(import.meta.url);
    const { defineConfig } = require("@mikro-orm/libsql");
    return defineConfig({ ...options, dbName: ":memory:" });
}

export function config(): IConfig {
    const keysDir = join(import.meta.dirname, "..", "..", "keys");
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
        // explicit classes: no file discovery (works the same compiled, with
        // ts-node and in the tests)
        entities: [UserEntity, OAuthProviderEntity, CredentialsEmbeddable],
        loadStrategy: LoadStrategy.JOINED,
        // The global EntityManager keeps every loaded entity forever (memory leak):
        // only the tests, which call services outside of a request, may use it.
        allowGlobalContext: process.env.NODE_ENV === "test",
        // property types from the TypeScript metadata (emitDecoratorMetadata)
        metadataProvider: ReflectMetadataProvider,
        extensions: [Migrator],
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
        // revoked tokens and rate limit counters in NATS KV, shared by the
        // replicas; in memory for the unit tests (no NATS server)
        natsKv: process.env.NODE_ENV !== "test",
        throttler: {
            // NESTSV_AUTH_THROTTLE_TTL is in seconds, the throttler counts in ms
            ttl: parseInt(process.env.NESTSV_AUTH_THROTTLE_TTL, 10) * 1000,
            limit: parseInt(process.env.NESTSV_AUTH_THROTTLE_LIMIT, 10),
        },
        testing,
        oauth2: {
            // default: <domain>/oauth/app (see Oauth2Controller)
            appRedirect: process.env.OAUTH_APP_REDIRECT || undefined,
            apple:
                process.env.APPLE_CLIENT_ID &&
                process.env.APPLE_TEAM_ID &&
                process.env.APPLE_KEY_ID &&
                process.env.APPLE_PRIVATE_KEY
                    ? {
                          clientId: process.env.APPLE_CLIENT_ID,
                          teamId: process.env.APPLE_TEAM_ID,
                          keyId: process.env.APPLE_KEY_ID,
                          // a .p8 key in one line: "\n" escapes become new lines
                          privateKey: process.env.APPLE_PRIVATE_KEY.replace(
                              /\\n/g,
                              "\n",
                          ),
                      }
                    : null,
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
