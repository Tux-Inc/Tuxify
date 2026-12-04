/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: sign-in.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for signing in

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length, MinLength } from "class-validator";

/* The code is defining a TypeScript class called `SignInDto` which is used as a
Data Transfer Object (DTO) for signing in. */
export abstract class SignInDto {
    @ApiProperty({
        description: "Username or email",
        examples: ["john.doe", "john.doe@gmail.com"],
        minLength: 3,
        maxLength: 255,
        type: String,
    })
    @IsString()
    @Length(3, 255)
    public emailOrUsername: string;

    @ApiProperty({
        description: "User's password",
        minLength: 1,
        type: String,
    })
    @IsString()
    @MinLength(1)
    public password: string;
}
