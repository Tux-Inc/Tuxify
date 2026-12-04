/*
SPDX-License-Identifier: MIT
File Name: gmail.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: GmailController for GmailController logic and routes definitio
Copyright (c) 2023 Tux Inc.
*/

import { Controller } from "@nestjs/common";
import { GmailService } from "./gmail.service.js";
import { EventPattern } from "@nestjs/microservices";
import { AddedProvider } from "@tuxify/common";

/* The GmailController class is a TypeScript controller that handles events
related to adding a user to a publisher in the Gmail service. */
@Controller("gmail")
export class GmailController {
    /**
     * The constructor function takes a GmailService object as a parameter and
     * assigns it to the gmailService property.
     * @param {GmailService} gmailService - The `gmailService` parameter is of
     * type `GmailService` and is marked as `public` and `readonly`. This means
     * that it is a required parameter for the constructor and cannot be modified
     * after the object is created. The `GmailService` is likely a service or
     * class that provides
     */
    constructor(public readonly gmailService: GmailService) {}

    @EventPattern("provider.google.add.callback.success")
    /**
     * The function `addUserToPublisher` adds a user to a publisher using the
     * `gmailService` service.
     * @param {AddedProvider} addedProvider - The addedProvider parameter is an
     * object that contains information about the provider being added. It likely
     * includes properties such as the provider's name, email address, and any
     * other relevant details.
     * @returns a Promise that resolves to void.
     */
    async addUserToPublisher(addedProvider: AddedProvider): Promise<void> {
        return await this.gmailService.addUserToPublisher(addedProvider);
    }
}
