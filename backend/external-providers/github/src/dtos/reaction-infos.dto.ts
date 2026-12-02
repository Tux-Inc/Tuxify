/*
SPDX-License-Identifier: MIT
File Name: added-provider.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for added provider
Copyright (c) 2023 Tux Inc.
*/

/* The ReactionInfos class is a TypeScript class that represents information about
a reaction. */
export class ReactionInfos {
    /**
     * The constructor function creates an instance of a class with a readonly name
     * property.
     * @param {string} name - The name parameter is a string that is marked as
     * readonly. This means that once the name is assigned a value, it cannot be
     * changed.
     */
    constructor(public readonly name: string) {}
}
