/*
SPDX-License-Identifier: MIT
File Name: google.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GoogleController for GoogleController logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Controller, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { GOOGLE_PROVIDER, announceProvider } from "@tuxify/common";

/* Publishes the catalog of the google provider (its manifest, declared in
@tuxify/common) to the NATS KV catalog when the service starts. */
@Controller()
export class GoogleController implements OnApplicationBootstrap {
    private readonly logger = new Logger(GoogleController.name);

    onApplicationBootstrap(): void {
        void announceProvider(GOOGLE_PROVIDER, this.logger);
    }
}
