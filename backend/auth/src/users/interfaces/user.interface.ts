/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: user.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ICredentials } from "./credentials.interface.js";

/* The `export interface IUser` is defining an interface in TypeScript called
`IUser`. An interface is a way to define the structure of an object. In this
case, the `IUser` interface has several properties such as `id`, `name`,
`username`, `email`, `password`, `confirmed`, `credentials`, `createdAt`, and
`updatedAt`. Each property has a specific type, such as `number`, `string`,
`boolean`, `ICredentials`, or `Date`. This interface can be used to define
objects that adhere to this structure, ensuring that they have all the required
properties and their types match the specified types. The `export` keyword
makes this interface accessible to other files that import it. */
export interface IUser {
    id: number;
    name: string;
    username: string;
    email: string;
    password: string;
    confirmed: boolean;
    credentials: ICredentials;
    createdAt: Date;
    updatedAt: Date;
}
