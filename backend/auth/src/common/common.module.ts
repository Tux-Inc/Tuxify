// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { Global, Module } from "@nestjs/common";
import { CommonService } from "./common.service";

@Global()
@Module({
    providers: [CommonService],
    exports: [CommonService],
})

/* The CommonModule is a TypeScript class that can be exported and used in other
modules. */
export class CommonModule {}
