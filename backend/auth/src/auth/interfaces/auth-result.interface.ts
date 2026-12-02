/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth-result.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for auth result

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IUser } from "../../users/interfaces/user.interface.js";

/* The `export interface IAuthResult` is defining an interface in TypeScript
called `IAuthResult`. This interface specifies the structure of an
authentication result object. It has three properties: */
export interface IAuthResult {
    user: IUser;
    accessToken: string;
    refreshToken: string;
}
