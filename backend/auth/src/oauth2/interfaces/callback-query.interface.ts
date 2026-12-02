/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: callback-query.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for callback query

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The `export interface ICallbackQuery` is defining a TypeScript interface called
`ICallbackQuery`. An interface in TypeScript is a way to define the shape or
structure of an object. In this case, the `ICallbackQuery` interface has two
properties: `code` and `state`, both of which are of type `string` and marked
as `readonly`, meaning they cannot be modified once assigned a value. This
interface can be exported and used in other parts of the codebase to ensure
consistency and type safety when working with objects that have the same
structure. */

export interface ICallbackQuery {
    readonly code: string;
    readonly state: string;
}
