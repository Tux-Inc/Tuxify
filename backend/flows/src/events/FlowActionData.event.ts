/*
SPDX-License-Identifier: MIT
File Name: FlowActionData.event.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Event for flow action data
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `FlowActionData`. An interface in
TypeScript is a way to define the structure of an object. */
export interface FlowActionData {
    userId: number;
    actionName: string;
    data: unknown;
}
