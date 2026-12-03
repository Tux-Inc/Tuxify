/*
SPDX-License-Identifier: MIT
File Name: IUser.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the user

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `User` in TypeScript. An interface is a
way to define the structure of an object. In this case, the `User` interface
has the following properties: */
export interface User {
    id: number;
    name: string;
    username: string;
    email: string;
    createdAt: string;
    updatedAt: string;
    /** false for an account created with Google, Microsoft or GitHub */
    hasPassword?: boolean;
}
