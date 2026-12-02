/*
 * SPDX-License-Identifier: MIT
 * File Name: microsoft.controller.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { MicrosoftService } from "./microsoft.service";
import { MICROSOFT_ACTIONS } from "./actions/actions.controller";
import { MICROSOFT_REACTIONS } from "./reactions/reactions.controller";
import { ActionReaction, ActionReactionService } from "@tuxify/common";
import {
    Controller,
    Inject,
    Logger,
    OnApplicationBootstrap,
} from "@nestjs/common";
import { ClientProxy, EventPattern } from "@nestjs/microservices";

/* The MicrosoftController class is a TypeScript controller that handles actions
and reactions for the Microsoft service. */
@Controller()
export class MicrosoftController implements OnApplicationBootstrap {
    private readonly logger: Logger = new Logger(MicrosoftController.name);
    private availableActions: ActionReaction[] = [];
    private availableReactions: ActionReaction[] = [];

    /**
     * The constructor function periodically emits a heartbeat message containing
     * information about the Microsoft service to a NATS client.
     * @param {MicrosoftService} microsoftService - The `microsoftService`
     * parameter is of type `MicrosoftService`. It is a dependency that is
     * injected into the constructor. It is used to interact with the Microsoft
     * service and perform various operations.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is an instance
     * of the `ClientProxy` class, which is used to communicate with a NATS
     * server. It is injected into the constructor using the `@Inject` decorator.
     */
    constructor(
        private readonly microsoftService: MicrosoftService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /** Full catalog of the provider; static, so published once instead of every 5 seconds. */
    private readonly catalog: ActionReactionService = {
        name: "microsoft",
        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/1024px-Microsoft_logo.svg.png",
        title: "Microsoft",
        description:
            "Microsoft is a service that provides a lot of services like Office 365, Azure, etc.",
        actions: MICROSOFT_ACTIONS,
        reactions: MICROSOFT_REACTIONS,
    };

    onApplicationBootstrap(): void {
        this.publishCatalog();
    }

    /** The providers service asks for the catalogs when it starts. */
    @EventPattern("providers.catalog.request")
    publishCatalog(): void {
        this.natsClient.emit<ActionReactionService>(
            "heartbeat.providers.microsoft",
            this.catalog,
        );
    }
}
