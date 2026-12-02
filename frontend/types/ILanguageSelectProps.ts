/*
SPDX-License-Identifier: MIT
File Name: ILanguageSelectProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the language select component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `ILanguageSelectProps`. An interface in
TypeScript is a way to define the structure of an object. */
export interface ILanguageSelectProps {
    label: string;
    icon: string;
    click: () => string;
}
