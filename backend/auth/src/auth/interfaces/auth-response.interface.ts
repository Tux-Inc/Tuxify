/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth-response.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for auth response user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IAuthResponseUser } from "./auth-response-user.interface.js";

/* The `export interface IAuthResponse` is defining an interface in TypeScript.
This interface represents the structure of an authentication response object.
It has three properties: */
export interface IAuthResponse {
    user: IAuthResponseUser;
    accessToken: string;
    /** The refresh token is only sent as an httpOnly cookie. */
}
