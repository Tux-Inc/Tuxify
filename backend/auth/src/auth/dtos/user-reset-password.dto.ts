/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: user-reset-password.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for resetting password

Copyright (c) 2023 Tux Inc.
*/

/* The UserResetPasswordDto class represents the data transfer object for
resetting a user's password, containing the user's email and the reset link. */
export class UserResetPasswordDto {
    constructor(
        public readonly email: string,
        public readonly resetLink: string,
    ) {}
}
