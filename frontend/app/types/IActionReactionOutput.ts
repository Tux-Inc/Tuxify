/*
SPDX-License-Identifier: MIT
File Name: IActionReactionOutput.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the action reaction output component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IActionReactionOutput` with a generic
type `T`. The interface has three properties: */
export interface IActionReactionOutput<T> {
    name: string;
    title: string;
    value?: T;
}
