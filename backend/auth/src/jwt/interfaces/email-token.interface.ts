/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: email-token.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Email token interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IAccessPayload } from "./access-token.interface.js";
import { ITokenBase } from "./token-base.interface.js";

/* The `export interface IEmailPayload extends IAccessPayload` is extending the
`IAccessPayload` interface and adding an additional property `version` of type
`number`. This means that any object that implements the `IEmailPayload`
interface must also include all the properties defined in the `IAccessPayload`
interface, as well as the `version` property. */
export interface IEmailPayload extends IAccessPayload {
    version: number;
}

/* The line `export interface IEmailToken extends IEmailPayload, ITokenBase {}` is
creating an interface called `IEmailToken` that extends both the
`IEmailPayload` and `ITokenBase` interfaces. */
export interface IEmailToken extends IEmailPayload, ITokenBase {}
