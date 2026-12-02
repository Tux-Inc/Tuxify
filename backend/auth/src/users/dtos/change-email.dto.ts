/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: change-email.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for changing email

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { PasswordDto } from "./password.dto.js";
import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, Length } from "class-validator";

/* The code is defining an abstract class called `ChangeEmailDto` that extends
another class called `PasswordDto`. */
export abstract class ChangeEmailDto extends PasswordDto {
    @ApiProperty({
        description: "The email of the user",
        example: "someone@gmail.com",
        minLength: 5,
        maxLength: 255,
        type: String,
    })
    @IsString()
    @IsEmail()
    @Length(5, 255)
    public email: string;
}
