// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { IUser } from "./user.interface";
import { OAuthProvidersEnum } from "../enums/oauth-providers.enum";

/* The `IOAuthProvider` interface defines the structure of an OAuth provider
object. It has the following properties: */
export interface IOAuthProvider {
    readonly provider: OAuthProvidersEnum;
    readonly user: IUser;
    readonly createdAt: Date;
    readonly updatedAt: Date;
}
