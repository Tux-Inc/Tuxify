/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: sign-up.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for signing up a user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, Length, Matches } from "class-validator";
import { NAME_REGEX } from "../../common/consts/regex.const.js";
import { PasswordsDto } from "./passwords.dto.js";

/* The code is defining a TypeScript class called `SignUpDto` that extends another
class called `PasswordsDto`. */
export abstract class SignUpDto extends PasswordsDto {
    @ApiProperty({
        description: "The user name",
        minLength: 3,
        maxLength: 100,
        type: String,
    })
    @IsString()
    @Length(3, 100, {
        message: "Name has to be between 3 and 100 characters.",
    })
    @Matches(NAME_REGEX, {
        message: "Name can only contain letters, dtos, numbers and spaces.",
    })
    public name!: string;

    @ApiProperty({
        description: "The user email",
        example: "example@gmail.com",
        minLength: 5,
        maxLength: 255,
        type: String,
    })
    @IsString()
    @IsEmail()
    @Length(5, 255)
    public email!: string;
}
