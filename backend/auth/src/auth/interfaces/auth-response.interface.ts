// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { IAuthResponseUser } from "./auth-response-user.interface";

/* The `export interface IAuthResponse` is defining an interface in TypeScript.
This interface represents the structure of an authentication response object.
It has three properties: */
export interface IAuthResponse {
    user: IAuthResponseUser;
    accessToken: string;
    /** The refresh token is only sent as an httpOnly cookie. */
}
