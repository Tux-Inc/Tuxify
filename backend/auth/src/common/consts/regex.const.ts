/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: regex.const.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Regex constants for the auth module

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

// checks if a password has at least one uppercase letter and a number or special character
export const PASSWORD_REGEX =
    /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

// checks if a string has only letters, numbers, spaces, apostrophes, dots and dashes
export const NAME_REGEX = /(^[\p{L}\d'.\s-]*$)/u;
export const SLUG_REGEX = /^[a-z\d]+(?:(\.|-|_)[a-z\d]+)*$/;
export const BCRYPT_HASH_OR_UNSET =
    /(UNSET|(\$2[abxy]?\$\d{1,2}\$[A-Za-z\d./]{53}))/;
