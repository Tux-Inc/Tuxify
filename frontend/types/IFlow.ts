/*
SPDX-License-Identifier: MIT
File Name: IFlow.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the flow component

Copyright (c) 2023 Tux Inc.
*/

import type { IBlockFullProps } from "~/types/IBlockFullProps";

/* The `export interface IFlow` is defining an interface in TypeScript called
`IFlow`. */
export interface IFlow {
    _id?: string;
    name: string;
    description?: string;
    data: IBlockFullProps[];
    userId?: number;
    enabled?: boolean;
    isValid?: boolean;
    lastRun?: Date;
    createdAt?: Date;
    updatedAt?: Date;
}
