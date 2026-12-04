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

/* The ActionsController class is responsible for periodically emitting available
actions to the NATS client. */
@Controller("actions")
export class ActionsController {
    constructor(
        public readonly actionsService: ActionsService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}
}
