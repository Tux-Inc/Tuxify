// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { IsString, MaxLength } from "class-validator";

export class CallbackQueryDto {
    @IsString()
    @MaxLength(2048)
    public readonly code: string;

    @IsString()
    @MaxLength(512)
    public readonly state: string;
}
