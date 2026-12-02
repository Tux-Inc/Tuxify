// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { INodeType } from "~/types/INodeType";

export type INodeListElement = Omit<INodeType, "component">;
