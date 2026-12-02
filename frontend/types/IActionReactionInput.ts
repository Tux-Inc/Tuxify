/*
SPDX-License-Identifier: MIT
File Name: IActionReactionInput.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the action reaction input component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IActionReactionInput`. An interface
in TypeScript is a way to define the structure of an object. */
export interface IActionReactionInput {
    name: string;
    title: string;
    placeholder: string;
    required: boolean;
    value: string;
}
