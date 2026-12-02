/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: passwords.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for passwords

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length, Matches, MinLength } from "class-validator";
import { PASSWORD_REGEX } from "../../common/consts/regex.const.js";

/* The `PasswordsDto` class is a Data Transfer Object (DTO) used for validating
and transferring password-related data. It contains two properties: */
export abstract class PasswordsDto {
    @ApiProperty({
        description: "New password",
        minLength: 8,
        maxLength: 35,
        type: String,
    })
    @IsString()
    @Length(8, 35)
    @Matches(PASSWORD_REGEX, {
        message:
            "Password requires a lowercase letter, an uppercase letter, and a number or symbol",
    })
    public password1!: string;

    @ApiProperty({
        description: "Password confirmation",
        minLength: 1,
        type: String,
    })
    @IsString()
    @MinLength(1)
    public password2!: string;
}
