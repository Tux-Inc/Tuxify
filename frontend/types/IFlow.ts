// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
