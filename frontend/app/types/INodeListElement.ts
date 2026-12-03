/*
SPDX-License-Identifier: MIT
File Name: INodeListElement.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the node list element component

Copyright (c) 2023 Tux Inc.
*/

import type { INodeType } from "~/types/INodeType";

export type INodeListElement = Omit<INodeType, "component">;
