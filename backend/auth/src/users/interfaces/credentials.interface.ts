/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: credentials.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for credentials

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `ICredentials`. An interface in
TypeScript is a way to define the structure of an object. In this case, the
`ICredentials` interface has four properties: */
export interface ICredentials {
    version: number;
    lastPassword: string;
    passwordUpdatedAt: number;
    updatedAt: number;
}
