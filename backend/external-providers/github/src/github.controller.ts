/*
SPDX-License-Identifier: MIT
File Name: github.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Controller for github provider
Copyright (c) 2023 Tux Inc.
*/

import { Controller, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { GITHUB_PROVIDER, announceProvider } from "@tuxify/common";

/* Publishes the catalog of the github provider (its manifest, declared in
@tuxify/common) to the NATS KV catalog when the service starts. */
@Controller()
export class GithubController implements OnApplicationBootstrap {
    private readonly logger = new Logger(GithubController.name);

    onApplicationBootstrap(): void {
        void announceProvider(GITHUB_PROVIDER, this.logger);
    }
}
