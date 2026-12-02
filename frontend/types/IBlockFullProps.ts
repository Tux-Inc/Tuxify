// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
