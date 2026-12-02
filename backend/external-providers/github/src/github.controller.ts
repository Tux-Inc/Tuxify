/*
SPDX-License-Identifier: MIT
File Name: github.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Controller for github provider
Copyright (c) 2023 Tux Inc.
*/

import { GithubService } from "./github.service.js";
import { GITHUB_ACTIONS } from "./actions/actions.controller.js";
import { GITHUB_REACTIONS } from "./reactions/reactions.controller.js";
import { ActionReactionService } from "@tuxify/common";
import {
    Controller,
    Inject,
    Logger,
    OnApplicationBootstrap,
} from "@nestjs/common";
import { ClientProxy, EventPattern } from "@nestjs/microservices";

/* The GithubController class is responsible for managing available actions and
reactions for the Github provider and sending heartbeat updates. */
@Controller()
export class GithubController implements OnApplicationBootstrap {
    public readonly logger: Logger = new Logger(GithubController.name);

    /**
     * The constructor function periodically emits a heartbeat message containing
     * information about the Github provider to a NATS client.
     * @param {GithubService} githubService - The `githubService` parameter is an
     * instance of the `GithubService` class. It is a dependency that is injected
     * into the constructor.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is an instance
     * of the `ClientProxy` class, which is used to communicate with a NATS server.
     * It is injected into the constructor using the `@Inject` decorator.
     */
    constructor(
        private readonly githubService: GithubService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /** Full catalog of the provider; static, so published once instead of every 5 seconds. */
    private readonly catalog: ActionReactionService = {
        name: "github",
        image: "https://upload.wikimedia.org/wikipedia/commons/9/91/Octicons-mark-github.svg",
        title: "Github",
        description:
            "Github is a place for developer to share and discover code",
        actions: GITHUB_ACTIONS,
        reactions: GITHUB_REACTIONS,
    };

    onApplicationBootstrap(): void {
        this.publishCatalog();
    }

    /** The providers service asks for the catalogs when it starts. */
    @EventPattern("providers.catalog.request")
    publishCatalog(): void {
        this.natsClient.emit<ActionReactionService>(
            "heartbeat.providers.github",
            this.catalog,
        );
    }
}
