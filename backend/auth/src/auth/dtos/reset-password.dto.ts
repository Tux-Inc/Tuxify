/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: reset-password.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for resetting password

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsJWT, IsString } from "class-validator";
import { PasswordsDto } from "./passwords.dto.js";

/* The code snippet is defining a TypeScript class called `ResetPasswordDto` that
extends another class called `PasswordsDto`. */
export abstract class ResetPasswordDto extends PasswordsDto {
    @ApiProperty({
        description: "The JWT token sent to the user email",
        example: "<reset token from the email>",
        type: String,
    })
    @IsString()
    @IsJWT()
    public resetToken!: string;
}
