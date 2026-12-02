/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: current-user.decorator.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Decorator to get the current user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { FastifyRequest } from "fastify";

/* The code is creating a decorator called `CurrentUser` using the
`createParamDecorator` function from the `@nestjs/common` package. */
export const CurrentUser = createParamDecorator(
    (_, context: ExecutionContext): number | undefined => {
        return context.switchToHttp().getRequest<FastifyRequest>()?.user;
    },
);
