/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: get-user.params.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for get user params

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length } from "class-validator";

/* The code is defining an abstract class called `GetUserParams`. This class is
used as a Data Transfer Object (DTO) for retrieving user information. */
export abstract class GetUserParams {
    @ApiProperty({
        description: "The id or username of the user",
        type: String,
        example: "1 or 'username'",
    })
    @IsString()
    @Length(1, 106)
    public idOrUsername: string;
}
