/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: user.entity.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Entity for user

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { Collection } from "@mikro-orm/core";
import {
    Embedded,
    Entity,
    OneToMany,
    PrimaryKey,
    Property,
} from "@mikro-orm/decorators/legacy";
import {
    BCRYPT_HASH_OR_UNSET,
    NAME_REGEX,
    SLUG_REGEX,
} from "../../common/consts/regex.const.js";
import { IUser } from "../interfaces/user.interface.js";
import { OAuthProviderEntity } from "./oauth-provider.entity.js";
import { CredentialsEmbeddable } from "../embeddables/credentials.embeddable.js";
import { IsBoolean, IsEmail, IsString, Length, Matches } from "class-validator";

/* The UserEntity class represents a user entity with various properties and
relationships. */
@Entity({ tableName: "users" })
export class UserEntity implements IUser {
    @PrimaryKey()
    public id: number;

    @Property({ columnType: "varchar", length: 100 })
    @IsString()
    @Length(3, 100)
    @Matches(NAME_REGEX, {
        message: "Name must not have special characters",
    })
    public name: string;

    @Property({ columnType: "varchar", length: 106 })
    @IsString()
    @Length(3, 106)
    @Matches(SLUG_REGEX, {
        message: "Username must be a valid slugs",
    })
    public username: string;

    @Property({ columnType: "varchar", length: 255 })
    @IsString()
    @IsEmail()
    @Length(5, 255)
    public email: string;

    @Property({ columnType: "varchar", length: 60 })
    @IsString()
    @Length(5, 60)
    @Matches(BCRYPT_HASH_OR_UNSET)
    public password: string;

    @Property({ columnType: "boolean", default: false })
    @IsBoolean()
    public confirmed: true | false = false;

    @Embedded(() => CredentialsEmbeddable)
    public credentials: CredentialsEmbeddable = new CredentialsEmbeddable();

    @Property({ onCreate: () => new Date() })
    public createdAt: Date = new Date();

    @Property({ onUpdate: () => new Date() })
    public updatedAt: Date = new Date();

    @OneToMany(() => OAuthProviderEntity, (oauth) => oauth.user)
    public oauthProviders = new Collection<OAuthProviderEntity, UserEntity>(
        this,
    );
}
