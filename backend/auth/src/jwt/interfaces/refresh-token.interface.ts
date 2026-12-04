/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: refresh-token.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Refresh token interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ITokenBase } from "./token-base.interface.js";
import { IEmailPayload } from "./email-token.interface.js";

/* The `export interface IRefreshPayload extends IEmailPayload` is creating an
interface called `IRefreshPayload` that extends the `IEmailPayload` interface.
This means that the `IRefreshPayload` interface will inherit all the properties
and methods from the `IEmailPayload` interface. */
export interface IRefreshPayload extends IEmailPayload {
    tokenId: string;
}

/* The line `export interface IRefreshToken extends IRefreshPayload, ITokenBase
{}` is creating an interface called `IRefreshToken` that extends both the
`IRefreshPayload` and `ITokenBase` interfaces. This means that the
`IRefreshToken` interface will inherit all the properties and methods from both
the `IRefreshPayload` and `ITokenBase` interfaces. */
export interface IRefreshToken extends IRefreshPayload, ITokenBase {}
