// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// Environment of the unit tests: everything the auth config requires, an
// in-memory SQLite database and a fresh RS256 key pair. No .env, no Docker.
import { generateKeyPairSync } from "crypto";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
});

const defaults: Record<string, string> = {
    NODE_ENV: "test",
    AUTH_DB_DRIVER: "sqlite",
    NESTSV_AUTH_ID: "5261d0ba-6793-4525-b99a-431dce1c7fc1",
    NESTSV_AUTH_PORT: "3010",
    NESTSV_AUTH_DOMAIN: "http://localhost:8080",
    NESTSV_AUTH_URL: "http://localhost:3010",
    NESTSV_AUTH_THROTTLE_TTL: "60",
    NESTSV_AUTH_THROTTLE_LIMIT: "20",
    POSTGRES_HOST: "unused",
    POSTGRES_PORT: "5432",
    POSTGRES_USER: "unused",
    POSTGRES_PASSWORD: "unused",
    POSTGRES_DB: "tuxify",
    REDIS_HOST: "redis://unused:6379",
    JWT_ACCESS_TIME: "600",
    JWT_CONFIRMATION_SECRET: "test-confirmation-secret",
    JWT_CONFIRMATION_TIME: "3600",
    JWT_RESET_PASSWORD_SECRET: "test-reset-secret",
    JWT_RESET_PASSWORD_TIME: "1800",
    JWT_REFRESH_SECRET: "test-refresh-secret",
    JWT_REFRESH_TIME: "604800",
    REFRESH_COOKIE: "rf",
    COOKIE_SECRET: "test-cookie-secret",
    MICROSOFT_CLIENT_ID: "test-microsoft-id",
    MICROSOFT_CLIENT_SECRET: "test-microsoft-secret",
    GOOGLE_CLIENT_ID: "test-google-id",
    GOOGLE_CLIENT_SECRET: "test-google-secret",
    FACEBOOK_CLIENT_ID: "test-facebook-id",
    FACEBOOK_CLIENT_SECRET: "test-facebook-secret",
    GH_CLIENT_ID: "test-github-id",
    GH_CLIENT_SECRET: "test-github-secret",
    JWT_ACCESS_PRIVATE_KEY: privateKey,
    JWT_ACCESS_PUBLIC_KEY: publicKey,
};

for (const [name, value] of Object.entries(defaults)) {
    process.env[name] = value;
}
