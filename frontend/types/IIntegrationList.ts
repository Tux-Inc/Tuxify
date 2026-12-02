/*
SPDX-License-Identifier: MIT
File Name: IIntegrationList.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the integration list component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `IIntegrationList`. An interface in
TypeScript is a way to define the structure of an object. In this case, the
`IIntegrationList` interface has four properties: */
export interface IIntegrationList {
    title: string;
    description: string;
    icon: string;
    alt: string;
}
