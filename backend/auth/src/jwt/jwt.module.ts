// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { JwtService } from "./jwt.service";

@Module({
    providers: [JwtService],
    exports: [JwtService],
})
/* The JwtModule class is exported in TypeScript. */
export class JwtModule {}
