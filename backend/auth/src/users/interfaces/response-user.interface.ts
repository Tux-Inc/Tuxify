// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

/* The code is defining an interface named `IResponseUser` in TypeScript. An
interface is a way to define the structure of an object. In this case, the
`IResponseUser` interface has the following properties: */
export interface IResponseUser {
    id: number;
    name: string;
    email: string;
    username: string;
    createdAt: string;
    updatedAt: string;
}
