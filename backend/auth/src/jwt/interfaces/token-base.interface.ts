// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

/* The code is defining an interface named `ITokenBase`. An interface in
TypeScript is a way to define the structure of an object. In this case, the
`ITokenBase` interface has five properties: */
export interface ITokenBase {
    iat: number;
    exp: number;
    iss: string;
    aud: string;
    sub: string;
}
