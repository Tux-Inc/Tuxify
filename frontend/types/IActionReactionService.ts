// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
