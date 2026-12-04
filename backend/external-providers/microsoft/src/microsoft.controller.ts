/*
 * SPDX-License-Identifier: MIT
 * File Name: microsoft.controller.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { Controller, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { MICROSOFT_PROVIDER, announceProvider } from "@tuxify/common";

/* Publishes the catalog of the microsoft provider (its manifest, declared in
@tuxify/common) to the NATS KV catalog when the service starts. */
@Controller()
export class MicrosoftController implements OnApplicationBootstrap {
    private readonly logger = new Logger(MicrosoftController.name);

    onApplicationBootstrap(): void {
        void announceProvider(MICROSOFT_PROVIDER, this.logger);
    }
}
