/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: jwt.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: JWT interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The `ISingleJwt` interface is defining the structure of a JSON Web Token (JWT)
for a single purpose. It has two properties: */
export interface ISingleJwt {
    secret: string;
    time: number;
}

/* The `IAccessJwt` interface is defining the structure of a JSON Web Token (JWT)
for access purposes. It has three properties: `publicKey`, `privateKey`, and
`time`. */
export interface IAccessJwt {
    publicKey: string;
    privateKey: string;
    time: number;
}

/* The `export interface IJwt` is defining an interface named `IJwt` that
describes the structure of a JSON Web Token (JWT) object. It has four
properties: `access`, `confirmation`, `resetPassword`, and `refresh`. */
export interface IJwt {
    access: IAccessJwt;
    confirmation: ISingleJwt;
    resetPassword: ISingleJwt;
    refresh: ISingleJwt;
}
