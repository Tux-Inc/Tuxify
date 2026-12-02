// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

/* The `export interface IAuthResponseUser` is defining a TypeScript interface. An
interface in TypeScript is a way to define the shape or structure of an object.
In this case, the `IAuthResponseUser` interface is defining the structure of an
object that represents a user's authentication response. */

export interface IAuthResponseUser {
    id: number;
    name: string;
    username: string;
    email: string;
    createdAt: string;
    updatedAt: string;
}
