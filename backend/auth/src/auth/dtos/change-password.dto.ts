/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: change-password.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for changing password

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { PasswordsDto } from "./passwords.dto.js";
import { IsOptional, IsString } from "class-validator";

/* The code is defining a TypeScript class called `ChangePasswordDto` that extends
another class called `PasswordsDto`. */
export abstract class ChangePasswordDto extends PasswordsDto {
    @ApiProperty({
        description: "The current password",
        minLength: 1,
        type: String,
    })
    @IsString()
    @IsOptional()
    public password?: string;
}
