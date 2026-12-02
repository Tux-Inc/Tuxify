/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: email.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for email

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, Length } from "class-validator";

/* The code snippet is defining an abstract class called `EmailDto`. */
export abstract class EmailDto {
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
