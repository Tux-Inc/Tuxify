/*
SPDX-License-Identifier: MIT
File Name: IActionReactionService.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the action reaction service component

Copyright (c) 2023 Tux Inc.
*/

import type { IActionReaction } from "~/types/IActionReaction";

/* The `export interface IActionReactionService` is defining an interface in
TypeScript. */
export interface IActionReactionService {
    name: string;
    image: string;
    title: string;
    description: string;
    actions: IActionReaction[];
    reactions: IActionReaction[];
    isConnected?: boolean;
}
