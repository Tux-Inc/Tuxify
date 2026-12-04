/*
SPDX-License-Identifier: MIT
File Name: GetFlow.event.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Event for get flow by id
Copyright (c) 2023 Tux Inc.
*/

/* The `export interface GetFlow` is defining an interface named `GetFlow`. This
interface has two properties: `id` of type `string` and `userId` of type
`number`. By exporting this interface, it can be used in other files or
modules. */
export interface GetFlow {
    id: string;
    userId: number;
}
