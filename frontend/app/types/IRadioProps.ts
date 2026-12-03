/*
SPDX-License-Identifier: MIT
File Name: IRadioProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the radio component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IRadioProps` in TypeScript. */
export interface IRadioProps {
    name: string;
    value: string;
    label: string;
    icon?: string;
    click: () => void;
}
