/*
SPDX-License-Identifier: MIT
File Name: actions.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Actions controller for Actions controller logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { ActionsService } from "./actions.service.js";
import { Controller, Inject } from "@nestjs/common";
import { ActionReaction } from "@tuxify/common";
import { ClientProxy, MessagePattern, Payload } from "@nestjs/microservices";
import { PubsubPushBody } from "./events/gmail-pubsub-publish.event.js";

/** Triggers of the google provider, published in its catalog (see google.controller). */
export const GOOGLE_ACTIONS: ActionReaction[] = [
    {
        name: "provider.google.action.gmail.receive",
        type: "action",
        title: "Receive an email",
        description:
            "Triggered when a new email is received on your Gmail account",
        inputs: [],
        outputs: [
            {
                name: "from",
                title: "From",
            },
            {
                name: "subject",
                title: "Subject",
            },
            {
                name: "body",
                title: "Body",
            },
        ],
    },
];

/* The ActionsController class is responsible for handling actions related to
receiving emails from a Gmail account and emitting available actions to a NATS
client. */
@Controller("actions")
export class ActionsController {
    /**
     * This constructor periodically emits a list of available actions to a NATS
     * client.
     * @param {ActionsService} actionsService - The `actionsService` parameter is
     * of type `ActionsService`. It is a service that provides various actions
     * that can be performed. It is likely used within the constructor to perform
     * actions or provide functionality related to actions.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is injected using the `@Inject` decorator. It is used to
     * communicate with the NATS messaging system.
     */
    constructor(
        public readonly actionsService: ActionsService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    @MessagePattern("provider.google.action.gmail.receive")
    /**
     * The function "receiveEmail" is an asynchronous function that takes in a
     * payload of type GmailPubsubPublishEvent and returns a Promise that resolves
     * to void.
     * @param {GmailPubsubPublishEvent} data - The `data` parameter is of type
     * `GmailPubsubPublishEvent` and represents the payload of the email message
     * received. It contains information about the email, such as the sender,
     * recipient, subject, and body.
     * @returns a Promise that resolves to void.
     */
    async receiveEmail(@Payload() data: PubsubPushBody): Promise<void> {
        return await this.actionsService.receiveEmail(data);
    }
}
