/*
SPDX-License-Identifier: MIT
File Name: google.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GoogleService for GoogleService logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Inject, Injectable, Logger } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";

/* The GoogleService class is a TypeScript class that is decorated with the
@Injectable() decorator and has a constructor that injects a NATS client. */
@Injectable()
export class GoogleService {
    private readonly logger: Logger = new Logger(GoogleService.name);

    /**
     * The constructor function takes in a client proxy object and injects it as a
     * dependency using the "NATS_CLIENT" token.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is being injected using the `@Inject` decorator. It is
     * likely being used to establish a connection to a NATS server for messaging
     * purposes.
     */
    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}
}
