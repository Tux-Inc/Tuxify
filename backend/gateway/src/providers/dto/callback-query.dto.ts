/*
SPDX-License-Identifier: MIT
File Name: callback-query.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for callback query file
Copyright (c) 2023 Tux Inc.
*/

import { IsString, MaxLength } from "class-validator";

export class CallbackQueryDto {
    @IsString()
    @MaxLength(2048)
    public readonly code: string;

    @IsString()
    @MaxLength(512)
    public readonly state: string;
}
