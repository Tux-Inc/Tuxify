// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsOptional, IsString, MinLength } from "class-validator";

/**
 * Confirmation of an account deletion: the password, or for an account
 * created with Google, Microsoft or GitHub (no password), its email typed
 * again.
 */
export class DeleteAccountDto {
    @ApiPropertyOptional({
        description: "The password of the account (accounts with a password)",
        type: String,
    })
    @IsOptional()
    @IsString()
    @MinLength(1)
    public password?: string;

    @ApiPropertyOptional({
        description:
            "The email of the account, typed again (accounts created with an external provider)",
        type: String,
    })
    @IsOptional()
    @IsEmail()
    public email?: string;
}
