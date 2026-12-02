/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: message.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for message

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `IMessage`. An interface in TypeScript
is a way to define the structure of an object. In this case, the `IMessage`
interface has two properties: `id` of type `string` and `message` of type
`string`. */
export interface IMessage {
    id: string;
    message: string;
}
