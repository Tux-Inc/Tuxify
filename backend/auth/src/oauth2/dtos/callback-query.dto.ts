/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: callback-query.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for callback query

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IsString } from "class-validator";
import { ICallbackQuery } from "../interfaces/callback-query.interface.js";

/* The code is defining an abstract class called `CallbackQueryDto` that
implements the `ICallbackQuery` interface. */
export abstract class CallbackQueryDto implements ICallbackQuery {
    @IsString()
    public code: string;

    @IsString()
    public state: string;
}
