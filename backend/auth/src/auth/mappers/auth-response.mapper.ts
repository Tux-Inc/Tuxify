/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: auth-response.mapper.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Mapper for auth response

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IAuthResponse } from "../interfaces/auth-response.interface.js";
import { IAuthResult } from "../interfaces/auth-result.interface.js";
import { AuthResponseUserMapper } from "./auth-response-user.mapper.js";

/* The AuthResponseMapper class is responsible for mapping the authentication
response data to a standardized format. */
export class AuthResponseMapper implements IAuthResponse {
    @ApiProperty({
        description: "User",
        type: AuthResponseUserMapper,
    })
    public readonly user: AuthResponseUserMapper;

    @ApiProperty({
        description: "Access token",
        example: "<access token (JWT)>",
        type: String,
    })
    public readonly accessToken: string;

    /**
     * The constructor function assigns the values from the IAuthResponse
     * interface to the current object.
     * @param {IAuthResponse} values - The `values` parameter is an object of type
     * `IAuthResponse`. It is used to initialize the properties of the current
     * object instance. The `Object.assign()` method is used to copy the values
     * from the `values` object to the current object instance.
     */
    constructor(values: IAuthResponse) {
        Object.assign(this, values);
    }

    /**
     * The function "map" takes an IAuthResult object and returns an
     * AuthResponseMapper object with mapped properties.
     * @param {IAuthResult} result - The `result` parameter is an object of type
     * `IAuthResult`.
     * @returns The code is returning an instance of the AuthResponseMapper class.
     */
    public static map(result: IAuthResult): AuthResponseMapper {
        return new AuthResponseMapper({
            user: AuthResponseUserMapper.map(result.user),
            accessToken: result.accessToken,
        });
    }
}
