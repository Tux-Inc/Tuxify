/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth-provider.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for oauth provider

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IUser } from "./user.interface.js";
import { OAuthProvidersEnum } from "../enums/oauth-providers.enum.js";

/* The `IOAuthProvider` interface defines the structure of an OAuth provider
object. It has the following properties: */
export interface IOAuthProvider {
    readonly provider: OAuthProvidersEnum;
    readonly user: IUser;
    readonly createdAt: Date;
    readonly updatedAt: Date;
}
