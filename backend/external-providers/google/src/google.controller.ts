/*
SPDX-License-Identifier: MIT
File Name: google.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GoogleController for GoogleController logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { GoogleService } from "./google.service.js";
import { GOOGLE_ACTIONS } from "./actions/actions.controller.js";
import { GOOGLE_REACTIONS } from "./reactions/reactions.controller.js";
import { ActionReactionService } from "@tuxify/common";
import {
    Controller,
    Inject,
    Logger,
    OnApplicationBootstrap,
} from "@nestjs/common";
import { ClientProxy, EventPattern } from "@nestjs/microservices";

/* The GoogleController class is a TypeScript controller that handles actions and
reactions for the Google service. */
@Controller()
export class GoogleController implements OnApplicationBootstrap {
    public readonly logger: Logger = new Logger(GoogleController.name);

    /**
     * The constructor function periodically emits a heartbeat message containing
     * information about the Google service to a NATS client.
     * @param {GoogleService} googleService - The `googleService` parameter is an
     * instance of the `GoogleService` class. It is being injected into the
     * constructor and is marked as `private readonly`, which means it is a
     * private property and cannot be modified outside of the constructor.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is injected using the `@Inject` decorator. It is used to
     * emit a heartbeat event to a NATS server every 5 seconds. The emitted event
     * contains information about the Google service, such as its name, image,
     */
    constructor(
        private readonly googleService: GoogleService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /** Full catalog of the provider; static, so published once instead of every 5 seconds. */
    private readonly catalog: ActionReactionService = {
        name: "google",
        image: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg",
        title: "Google",
        description:
            "Google service including Gmail, Sheets, Docs and many more...",
        actions: GOOGLE_ACTIONS,
        reactions: GOOGLE_REACTIONS,
    };

    onApplicationBootstrap(): void {
        this.publishCatalog();
    }

    /** The providers service asks for the catalogs when it starts. */
    @EventPattern("providers.catalog.request")
    publishCatalog(): void {
        this.natsClient.emit<ActionReactionService>(
            "heartbeat.providers.google",
            this.catalog,
        );
    }
}
