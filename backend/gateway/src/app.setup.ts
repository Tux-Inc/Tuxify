// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import helmet from "helmet";
import { ValidationPipe } from "@nestjs/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import { requestIdMiddleware, trustProxySetting } from "@tuxify/common";

const DEFAULT_CORS_ORIGINS = "http://localhost:8080,https://tuxify.tux-inc.com";

/** HTTP hardening shared by main.ts and the e2e tests. */
export function configureApp(app: NestExpressApplication): void {
    const proxy = trustProxySetting();
    if (proxy !== undefined) app.set("trust proxy", proxy);

    // correlation id: set before the guards, which already call the services
    app.use(requestIdMiddleware);
    app.use(helmet());
    app.useGlobalPipes(
        new ValidationPipe({
            // Undeclared fields are stripped, so clients cannot set userId, _id...
            whitelist: true,
            transform: true,
        }),
    );
    app.enableCors({
        // Needed for the provider linking cookie (see providers/link-state).
        credentials: true,
        origin: (process.env.CORS_ORIGINS || DEFAULT_CORS_ORIGINS)
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean),
    });
}
