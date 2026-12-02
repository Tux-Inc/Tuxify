/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: jwt.module.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: JWT module

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { Module } from "@nestjs/common";
import { JwtService } from "./jwt.service.js";

@Module({
    providers: [JwtService],
    exports: [JwtService],
})
/* The JwtModule class is exported in TypeScript. */
export class JwtModule {}
