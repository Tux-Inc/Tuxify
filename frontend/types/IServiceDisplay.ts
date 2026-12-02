// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { IActionDisplay } from "~/types/IActionDisplay";
import type { IReactionDisplay } from "~/types/IReactionDisplay";

/* The `export interface IServiceDisplay` is defining an interface in TypeScript.
An interface is a way to define the structure of an object. In this case, the
`IServiceDisplay` interface has the following properties: */
export interface IServiceDisplay {
    image: string;
    name: string;
    title: string;
    description: string;
    isConnected: boolean;
    actions: IActionDisplay[];
    reactions: IReactionDisplay[];
}
