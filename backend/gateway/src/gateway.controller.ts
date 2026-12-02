// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { lastValueFrom } from "rxjs";
import { ClientProxy } from "@nestjs/microservices";
import { Controller, Get, Inject, Req } from "@nestjs/common";

@Controller()
export class GatewayController {
    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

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
