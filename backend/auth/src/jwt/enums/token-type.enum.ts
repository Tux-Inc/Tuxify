/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: token-type.enum.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Token type enum

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an enum called `TokenTypeEnum` and exporting it. An enum
is a way to define a set of named values. In this case, the enum has four
values: `ACCESS`, `REFRESH`, `CONFIRMATION`, and `RESET_PASSWORD`. Each value
is assigned a string value. Enums are useful when you have a fixed set of
values that a variable can take. */

export enum TokenTypeEnum {
    ACCESS = "access",
    REFRESH = "refresh",
    CONFIRMATION = "confirmation",
    RESET_PASSWORD = "resetPassword",
}
