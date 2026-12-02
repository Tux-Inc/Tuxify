// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { FastifyRequest as Request } from "fastify";

/* The code `declare module "fastify" { ... }` is creating a declaration file for
the "fastify" module in TypeScript. */
declare module "fastify" {
    interface FastifyRequest extends Request {
        user?: number;
    }
}
