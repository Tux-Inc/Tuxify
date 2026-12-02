/*
SPDX-License-Identifier: MIT
File Name: IBlockOutput.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the block output component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IBlockOutput`. An interface in
TypeScript is a way to define the structure of an object. In this case, the
`IBlockOutput` interface has a single property called `label`, which is of type
`string`. This means that any object that implements the `IBlockOutput`
interface must have a `label` property of type `string`. The `export` keyword
is used to make the interface accessible to other files or modules that import
it. */
export interface IBlockOutput {
    label: string;
}
