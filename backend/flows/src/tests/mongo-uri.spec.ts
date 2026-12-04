// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { mongoUri } from "../mongo-uri.js";

describe("mongoUri", () => {
    const env = {
        NESTSV_FLOWS_MONGO_USER: "tuxify",
        // test fixture with the characters that need encoding, not a real password
        NESTSV_FLOWS_MONGO_PASSWORD: "p#ss@w/rd:1", // ggignore
        NESTSV_FLOWS_MONGO_HOST: "tuxify-api-flows-db",
        NESTSV_FLOWS_MONGO_PORT: "27017",
        NESTSV_FLOWS_MONGO_DB: "tuxify",
    };

    it("encodes the password and targets the configured database", () => {
        expect(mongoUri(env)).toBe(
            "mongodb://tuxify:p%23ss%40w%2Frd%3A1@tuxify-api-flows-db:27017/tuxify?authSource=tuxify",
        );
    });

    it("can authenticate against the admin database", () => {
        expect(
            mongoUri({ ...env, NESTSV_FLOWS_MONGO_AUTH_SOURCE: "admin" }),
        ).toMatch(/\/tuxify\?authSource=admin$/);
    });

    it("works without credentials (local database)", () => {
        expect(mongoUri({ NESTSV_FLOWS_MONGO_DB: "flows" })).toBe(
            "mongodb://localhost:27017/flows?authSource=flows",
        );
    });
});
