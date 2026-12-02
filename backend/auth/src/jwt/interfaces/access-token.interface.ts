// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { ITokenBase } from "./token-base.interface";

/* The `export interface IAccessPayload` is defining an interface called
`IAccessPayload`. This interface has a single property `id` of type `number`.
By exporting this interface, it can be used in other files and modules. */
export interface IAccessPayload {
    id: number;
}

/* The line `export interface IAccessToken extends IAccessPayload, ITokenBase {}`
is defining an interface called `IAccessToken` that extends both the
`IAccessPayload` and `ITokenBase` interfaces. This means that the
`IAccessToken` interface will inherit all the properties and methods from both
`IAccessPayload` and `ITokenBase`. */
export interface IAccessToken extends IAccessPayload, ITokenBase {}
