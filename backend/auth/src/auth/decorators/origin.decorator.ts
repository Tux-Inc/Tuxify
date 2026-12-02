// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { FastifyRequest } from "fastify";

/* The code is creating a decorator called `Origin` using the
`createParamDecorator` function from the `@nestjs/common` package. */
export const Origin = createParamDecorator(
    (_, context: ExecutionContext): string | undefined => {
        return context.switchToHttp().getRequest<FastifyRequest>().headers
            ?.origin;
    },
);
