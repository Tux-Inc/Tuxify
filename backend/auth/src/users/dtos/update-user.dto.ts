/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: update-user.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for updating user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length, Matches, ValidateIf } from "class-validator";
import { NAME_REGEX, SLUG_REGEX } from "../../common/consts/regex.const.js";
import { isNull, isUndefined } from "../../common/utils/validation.util.js";

/* The `UpdateUserDto` class is a Data Transfer Object (DTO) used for updating
user information. It contains two properties: `username` and `name`. */
export abstract class UpdateUserDto {
    @ApiProperty({
        description: "The new username",
        example: "new-username",
        type: String,
    })
    @IsString()
    @Length(3, 106)
    @Matches(SLUG_REGEX, {
        message: "Username must be a valid slugs",
    })
    @ValidateIf(
        (o: UpdateUserDto) =>
            !isUndefined(o.username) || isUndefined(o.name) || isNull(o.name),
    )
    public username?: string;

    @ApiProperty({
        description: "The new name",
        example: "John Doe",
        type: String,
    })
    @IsString()
    @Length(3, 100)
    @Matches(NAME_REGEX, {
        message: "Name must not have special characters",
    })
    @ValidateIf(
        (o: UpdateUserDto) =>
            !isUndefined(o.name) ||
            isUndefined(o.username) ||
            isNull(o.username),
    )
    public name?: string;
}
