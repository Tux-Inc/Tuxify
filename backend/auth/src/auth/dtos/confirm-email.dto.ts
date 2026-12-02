/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: confirm-email.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for confirming email

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsJWT, IsString } from "class-validator";

/* The code snippet is defining an abstract class called `ConfirmEmailDto`. */
export abstract class ConfirmEmailDto {
    @ApiProperty({
        description: "The JWT token sent to the user email",
        example: "<confirmation token from the email>",
        type: String,
    })
    @IsString()
    @IsJWT()
    public confirmationToken!: string;
}
