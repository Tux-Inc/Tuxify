// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { IUser } from "../../users/interfaces/user.interface";

/* The `export interface IAuthResult` is defining an interface in TypeScript
called `IAuthResult`. This interface specifies the structure of an
authentication result object. It has three properties: */
export interface IAuthResult {
    user: IUser;
    accessToken: string;
    refreshToken: string;
}
