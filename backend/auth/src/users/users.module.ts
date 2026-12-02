// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { MikroOrmModule } from "@mikro-orm/nestjs";
import { UserEntity } from "./entities/user.entity";
import { UsersController } from "./users.controller";
import { OAuthProviderEntity } from "./entities/oauth-provider.entity";

@Module({
    imports: [MikroOrmModule.forFeature([UserEntity, OAuthProviderEntity])],
    providers: [UsersService],
    exports: [UsersService],
    controllers: [UsersController],
})
/* The UsersModule class is exported as a module in TypeScript. */
export class UsersModule {}
