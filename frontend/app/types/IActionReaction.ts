/*
SPDX-License-Identifier: MIT
File Name: IActionReaction.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the action reaction component

Copyright (c) 2023 Tux Inc.
*/

import type { IActionReactionInput } from "~/types/IActionReactionInput";
import type { IActionReactionOutput } from "~/types/IActionReactionOutput";

/* The `export interface IActionReaction` is defining an interface in TypeScript. */
export interface IActionReaction {
    name: string;
    type: "action" | "reaction";
    title: string;
    description: string;
    inputs: IActionReactionInput[];
    outputs: IActionReactionOutput<unknown>[];
    uuid?: string;
}
