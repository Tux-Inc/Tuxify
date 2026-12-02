// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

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
