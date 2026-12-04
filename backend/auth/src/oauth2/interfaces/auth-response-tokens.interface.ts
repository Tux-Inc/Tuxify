/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth-response-tokens.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for auth response tokens

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `IAuthResponseTokensInterface`. This
interface has two properties: `accessToken` and `refreshToken`, both of which
are of type `string`. The `readonly` keyword indicates that these properties
can only be read and not modified. This interface is used to define the
structure of an object that represents the response tokens returned by an
authentication process. */
export interface IAuthResponseTokensInterface {
    readonly accessToken: string;
    readonly refreshToken: string;
}
