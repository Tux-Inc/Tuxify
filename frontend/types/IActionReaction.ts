// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
