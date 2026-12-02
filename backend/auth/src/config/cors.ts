// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import type { FastifyCorsOptions } from "@fastify/cors";

const DEFAULT_ORIGINS = "http://localhost:8080,https://tuxify.tux-inc.com";

/**
 * CORS of the auth routes: the site (CORS_ORIGINS) calls them with its
 * cookies. In production the site and the API share one host; CORS matters
 * in development and for the mobile application.
 */
export function corsOptions(
    origins = process.env.CORS_ORIGINS || DEFAULT_ORIGINS,
): FastifyCorsOptions {
    return {
        credentials: true,
        origin: origins
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean),
        // @fastify/cors 11 only allows GET, HEAD and POST by default: the
        // browser would block PATCH /api/users and DELETE /api/users
        methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
    };
}
