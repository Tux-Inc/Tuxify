/*
SPDX-License-Identifier: MIT
File Name: gateway.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Controller for gateway file
Copyright (c) 2023 Tux Inc.
*/

import { buildOpenApiDocument } from "./openapi.js";
import { lastValueFrom } from "rxjs";
import { ClientProxy } from "@nestjs/microservices";
import { Controller, Get, Inject, Req } from "@nestjs/common";

@Controller()
export class GatewayController {
    private openApiDocument?: object;

    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /** OpenAPI document of this API (generated from the shared schemas). */
    @Get("/openapi.json")
    openApi(): object {
        this.openApiDocument ??= buildOpenApiDocument();
        return this.openApiDocument;
    }

    @Get("/about.json")
    async sendAboutJson(@Req() req: any) {
        return {
            client: {
                host:
                    req.headers["x-forwarded-for"] ||
                    req.connection.remoteAddress,
            },
            server: {
                current_time: Date.now(),
                services: await lastValueFrom(
                    this.natsClient.send("infos.providers", {}),
                ),
            },
        };
    }
}
