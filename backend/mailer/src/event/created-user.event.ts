/*
SPDX-License-Identifier: MIT
File Name: created-user.event.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Event for created user file
Copyright (c) 2023 Tux Inc.
*/

/* The `CreatedUserEvent` class represents an event that is triggered when a user
is created, containing the user's email and a confirmation link. */
export class CreatedUserEvent {
    /**
     * The constructor function takes in an email and a confirmation link as
     * parameters and assigns them to the corresponding properties of the class.
     * @param {string} email - A string representing the email address of the
     * user. This parameter is marked as "readonly", which means that it cannot be
     * modified after it is set in the constructor.
     * @param {string} confirmationLink - A string representing the link that the
     * user needs to click on to confirm their email address.
     */
    constructor(
        public readonly email: string,
        public readonly confirmationLink: string,
    ) {}
}
