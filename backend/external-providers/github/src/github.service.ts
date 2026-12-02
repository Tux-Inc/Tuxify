/*
SPDX-License-Identifier: MIT
File Name: github.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Service for github controller, contains all the logic for the controller
Copyright (c) 2023 Tux Inc.
*/

import { Inject, Injectable, Logger } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";

/* The GithubService class is a TypeScript class that is used to interact with the
Github API and uses a logger and a NATS client. */
@Injectable()
export class GithubService {
    private readonly logger: Logger = new Logger(GithubService.name);

    /**
     * The constructor function takes in a client proxy object for the NATS
     * messaging system.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is being injected using the `@Inject` decorator. It is
     * likely a client for the NATS messaging system, which allows for communication
     * between microservices in a distributed system.
     */
    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}
}
