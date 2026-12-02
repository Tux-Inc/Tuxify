// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The code is defining an interface called `IActionReactionInput`. An interface
in TypeScript is a way to define the structure of an object. */
export interface IActionReactionInput {
    name: string;
    title: string;
    placeholder: string;
    required: boolean;
    value: string;
}
