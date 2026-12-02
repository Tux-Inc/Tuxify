/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth-provider-response.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for oauth provider response

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { OAuthProvidersEnum } from "../../users/enums/oauth-providers.enum.js";

/* The `export interface IOAuthProviderResponse` is defining an interface in
TypeScript. */
export interface IOAuthProviderResponse {
    readonly provider: OAuthProvidersEnum;
    readonly createdAt: string;
    readonly updatedAt: string;
}

/* The `export interface IOAuthProvidersResponse` is defining an interface in
TypeScript. It specifies that an object of type `IOAuthProvidersResponse`
should have a property called `data` which is an array of objects of type
`IOAuthProviderResponse`. The `readonly` keyword indicates that the property
cannot be modified once it is assigned a value. */
export interface IOAuthProvidersResponse {
    readonly data: IOAuthProviderResponse[];
}
