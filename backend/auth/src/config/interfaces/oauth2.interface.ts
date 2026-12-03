/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth2.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: OAuth2 interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IClient } from "@tuxify/common";
import type { AppleConfig } from "../../oauth2/apple.js";

/* The `export interface IOAuth2` is defining an interface named `IOAuth2` that
describes the configuration for different OAuth2 providers. It has four
properties: `microsoft`, `google`, `facebook`, and `github`, each of which is
of type `IClient | null`. */
export interface IOAuth2 {
    readonly microsoft: IClient | null;
    readonly google: IClient | null;
    readonly facebook: IClient | null;
    readonly github: IClient | null;
    /** Sign in with Apple (all four APPLE_* variables set), or null */
    readonly apple?: AppleConfig | null;
    /** Where the mobile app gets its one-time code (App / Universal Link). */
    readonly appRedirect?: string;
}
