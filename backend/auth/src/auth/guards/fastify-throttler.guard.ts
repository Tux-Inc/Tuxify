/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: fastify-throttler.guard.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Guard to throttle requests

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ExecutionContext, Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { FastifyReply, FastifyRequest } from "fastify";

/* Rate limit of the HTTP routes (sign-in, sign-up, password reset, OAuth...).
The same controllers also answer NATS messages from the other services: those
are not throttled. */
@Injectable()
export class FastifyThrottlerGuard extends ThrottlerGuard {
    public async canActivate(context: ExecutionContext): Promise<boolean> {
        if (context.getType() !== "http") {
            return true;
        }
        return super.canActivate(context);
    }

    public getRequestResponse(context: ExecutionContext) {
        const http = context.switchToHttp();
        return {
            req: http.getRequest<FastifyRequest>(),
            res: http.getResponse<FastifyReply>(),
        };
    }
}
