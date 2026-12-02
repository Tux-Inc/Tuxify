/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: token-base.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Token base interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `ITokenBase`. An interface in
TypeScript is a way to define the structure of an object. In this case, the
`ITokenBase` interface has five properties: */
export interface ITokenBase {
    iat: number;
    exp: number;
    iss: string;
    aud: string;
    sub: string;
}
