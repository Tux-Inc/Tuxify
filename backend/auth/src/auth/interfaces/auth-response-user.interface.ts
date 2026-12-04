/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth-response-user.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for auth response user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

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
    hasPassword: boolean;
}
