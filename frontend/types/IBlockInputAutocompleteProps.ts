/*
SPDX-License-Identifier: MIT
File Name: IBlockInputAutocompleteProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the block input autocomplete props component

Copyright (c) 2023 Tux Inc.
*/

import type { IBlockInput } from "~/types/IBlockInput";
import type { IBlockFullProps } from "~/types/IBlockFullProps";

/* The `export interface IBlockInputAutocompleteProps` is defining an interface in
TypeScript. This interface is used to define the props (properties) that can be
passed to the Block Input Autocomplete component. */
export interface IBlockInputAutocompleteProps {
    input: IBlockInput;
    currentBlock: IBlockFullProps;
    flowBlocks: IBlockFullProps[];
}
