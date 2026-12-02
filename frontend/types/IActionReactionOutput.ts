// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The code is defining an interface called `IActionReactionOutput` with a generic
type `T`. The interface has three properties: */
export interface IActionReactionOutput<T> {
    name: string;
    title: string;
    value?: T;
}
