/*
SPDX-License-Identifier: MIT
File Name: IBlockFullProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the block full props component

Copyright (c) 2023 Tux Inc.
*/

import type { IBlockPreviewProps } from "~/types/IBlockPreviewProps";
import type { IActionReactionInput } from "~/types/IActionReactionInput";
import type { IActionReactionOutput } from "~/types/IActionReactionOutput";

/* The `export interface IBlockFullProps` is defining an interface in TypeScript.
This interface extends another interface called `IBlockPreviewProps`. */
export interface IBlockFullProps extends IBlockPreviewProps {
    uuid?: string;
    type: "action" | "reaction";
    inputs: IActionReactionInput[];
    outputs: IActionReactionOutput<unknown>[];
}
