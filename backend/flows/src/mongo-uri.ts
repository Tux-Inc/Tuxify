// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/**
 * Connection string of the flows database.
 * - user and password are URL-encoded: a password with #, @, / or : broke the
 *   connection string
 * - the database name (NESTSV_FLOWS_MONGO_DB) is part of it: flows used to be
 *   stored in the default "test" database
 * - the user authenticates against that database by default, where
 *   database/init.js creates a readWrite-only user; set
 *   NESTSV_FLOWS_MONGO_AUTH_SOURCE=admin to use the root user instead
 */
export function mongoUri(env: NodeJS.ProcessEnv = process.env): string {
    const user = encodeURIComponent(env.NESTSV_FLOWS_MONGO_USER ?? "");
    const password = encodeURIComponent(env.NESTSV_FLOWS_MONGO_PASSWORD ?? "");
    const host = env.NESTSV_FLOWS_MONGO_HOST || "localhost";
    const port = env.NESTSV_FLOWS_MONGO_PORT || "27017";
    const database = env.NESTSV_FLOWS_MONGO_DB || "tuxify";
    const authSource = env.NESTSV_FLOWS_MONGO_AUTH_SOURCE || database;
    const credentials = user ? `${user}:${password}@` : "";
    return `mongodb://${credentials}${host}:${port}/${encodeURIComponent(database)}?authSource=${encodeURIComponent(authSource)}`;
}
