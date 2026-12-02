/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: password.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for password

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsString, MinLength } from "class-validator";

/* The code snippet is defining an abstract class called `PasswordDto`. */
export abstract class PasswordDto {
    @ApiProperty({
        description: "The password of the user",
        minLength: 1,
        type: String,
    })
    @IsString()
    @MinLength(1)
    public password: string;
}
