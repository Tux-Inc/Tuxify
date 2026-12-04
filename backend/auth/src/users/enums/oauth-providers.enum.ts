/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth-providers.enum.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Enum for oauth providers

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an enum called `OAuthProvidersEnum` that represents
different OAuth providers. Each provider is assigned a string value. The enum
includes the following providers: */
export enum OAuthProvidersEnum {
    LOCAL = "local",
    MICROSOFT = "microsoft",
    GOOGLE = "google",
    FACEBOOK = "facebook",
    GITHUB = "github",
    APPLE = "apple",
}
