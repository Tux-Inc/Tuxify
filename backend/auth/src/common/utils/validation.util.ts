/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: validation.util.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Validation utils

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/**
 * The function `isUndefined` checks if a value is of type `undefined`.
 * @param {unknown} value - The `value` parameter is of type `unknown`, which
 * means it can be any type.
 */
export const isUndefined = (value: unknown): value is undefined =>
    typeof value === "undefined";

/**
 * The function `isNull` checks if a value is null.
 * @param {unknown} value - The `value` parameter is of type `unknown`, which
 * means it can be any type.
 */
export const isNull = (value: unknown): value is null => value === null;
