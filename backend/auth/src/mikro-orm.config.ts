/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: mikro-orm.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration for mikro-orm

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { LoadStrategy } from "@mikro-orm/core";
import { ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import { Migrator } from "@mikro-orm/migrations";
import { defineConfig as definePGConfig } from "@mikro-orm/postgresql";
import { UserEntity } from "./users/entities/user.entity.js";
import { OAuthProviderEntity } from "./users/entities/oauth-provider.entity.js";
import { CredentialsEmbeddable } from "./users/embeddables/credentials.embeddable.js";

const baseOptions = {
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

const config = definePGConfig({
    ...baseOptions,
    password: process.env.POSTGRES_PASSWORD,
    user: process.env.POSTGRES_USER,
    host: process.env.POSTGRES_HOST,
    port: parseInt(process.env.POSTGRES_PORT, 10),
    dbName: process.env.POSTGRES_DB,
    schema: process.env.POSTGRES_DB,
});

export default config;
