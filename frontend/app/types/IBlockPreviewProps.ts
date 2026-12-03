/*
SPDX-License-Identifier: MIT
File Name: IBlockPreviewProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the block preview props component

Copyright (c) 2023 Tux Inc.
*/

import type { IServiceDisplay } from "~/types/IServiceDisplay";

/* The `export interface IBlockPreviewProps` is defining an interface named
`IBlockPreviewProps`. This interface specifies the structure and types of the
properties that a component should have in order to be used as a block preview. */
export interface IBlockPreviewProps {
    service: IServiceDisplay;
    name: string;
    title: string;
    description: string;
}
