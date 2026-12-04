/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth-provider.entity.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Entity for oauth provider

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { PrimaryKeyProp, type Rel } from "@mikro-orm/core";
import {
    Entity,
    Enum,
    ManyToOne,
    Property,
    Unique,
} from "@mikro-orm/decorators/legacy";
import { IsEnum } from "class-validator";
import { UserEntity } from "./user.entity.js";
import { OAuthProvidersEnum } from "../enums/oauth-providers.enum.js";
import { IOAuthProvider } from "../interfaces/oauth-provider.interface.js";

/* The class OAuthProviderEntity represents an entity for storing OAuth provider
information associated with a user. */
@Entity({ tableName: "oauth_providers" })
@Unique({ properties: ["provider", "user"] })
export class OAuthProviderEntity implements IOAuthProvider {
    @Enum({
        items: () => OAuthProvidersEnum,
        primary: true,
        columnType: "varchar",
        length: 9,
    })
    @IsEnum(OAuthProvidersEnum)
    public provider: OAuthProvidersEnum;

    @ManyToOne({
        entity: () => UserEntity,
        inversedBy: (u) => u.oauthProviders,
        primary: true,
        deleteRule: "cascade",
    })
    // Rel<>: no runtime reference to UserEntity in the decorator metadata (the
    // two entities import each other; the relation type comes from entity)
    public user: Rel<UserEntity>;

    @Property({ onCreate: () => new Date() })
    public createdAt: Date = new Date();

    @Property({ onUpdate: () => new Date() })
    public updatedAt: Date = new Date();

    [PrimaryKeyProp]?: ["provider", "user"];
}
