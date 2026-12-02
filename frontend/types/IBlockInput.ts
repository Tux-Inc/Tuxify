// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The `export interface IBlockInput` is defining an interface in TypeScript. An
interface is a way to define the structure of an object. In this case, the
`IBlockInput` interface has four properties: */
export interface IBlockInput {
    label: string;
    value: string;
    placeholder?: string;
    required: boolean;
}
