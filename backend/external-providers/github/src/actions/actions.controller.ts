/*
SPDX-License-Identifier: MIT
File Name: auth.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Module for auth

Copyright (c) 2023 Tux Inc.
*/

import { ActionsService } from "./actions.service.js";
import { ClientProxy } from "@nestjs/microservices";
import { Controller, Inject } from "@nestjs/common";
import { ActionReaction } from "@tuxify/common";

/** Triggers of the github provider, published in its catalog (see github.controller). */
export const GITHUB_ACTIONS: ActionReaction[] = [
    {
        name: "provider.github.action.issue.create",
        type: "action",
        title: "Issue created",
        description: "Trigger when a new issue is created",
        inputs: [
            {
                name: "repository",
                title: "Repository",
                placeholder: "owner/repository",
                required: true,
            },
        ],
        outputs: [
            {
                name: "issueNumber",
                title: "Issue number",
            },
            {
                name: "title",
                title: "Title",
            },
            {
                name: "body",
                title: "Body",
            },
        ],
    },
];

/* The ActionsController class is responsible for periodically emitting available
actions to the NATS client. */
@Controller("actions")
export class ActionsController {
    constructor(
        public readonly actionsService: ActionsService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}
}
