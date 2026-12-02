// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { Migration } from "@mikro-orm/migrations";

/**
 * Initial schema of the auth service (users and their OAuth providers).
 * Idempotent: databases created before the migrations (schema:create) are left
 * as they are, MikroORM 5 does not mark this migration as applied on its own.
 */
export class Migration20261201230739 extends Migration {
    async up(): Promise<void> {
        this.addSql('create schema if not exists "tuxify";');

        this.addSql(
            'create table if not exists "tuxify"."users" ("id" serial primary key, "name" varchar not null, "username" varchar not null, "email" varchar not null, "password" varchar not null, "confirmed" boolean not null default false, "credentials_version" int not null default 0, "credentials_last_password" varchar(255) not null default \'\', "credentials_password_updated_at" int not null default 1796166459, "credentials_updated_at" int not null default 1796166459, "created_at" timestamptz(0) not null, "updated_at" timestamptz(0) not null);',
        );

        this.addSql(
            'create table if not exists "tuxify"."oauth_providers" ("provider" text check ("provider" in (\'local\', \'microsoft\', \'google\', \'facebook\', \'github\')) not null, "user_id" int not null, "created_at" timestamptz(0) not null, "updated_at" timestamptz(0) not null, constraint "oauth_providers_pkey" primary key ("provider", "user_id"));',
        );
        this.addSql(
            `do $$ begin if not exists (select 1 from pg_constraint where conname = 'oauth_providers_provider_user_id_unique') then alter table "tuxify"."oauth_providers" add constraint "oauth_providers_provider_user_id_unique" unique ("provider", "user_id"); end if; end $$;`,
        );

        this.addSql(
            `do $$ begin if not exists (select 1 from pg_constraint where conname = 'oauth_providers_user_id_foreign') then alter table "tuxify"."oauth_providers" add constraint "oauth_providers_user_id_foreign" foreign key ("user_id") references "tuxify"."users" ("id") on update cascade on delete cascade; end if; end $$;`,
        );
    }

    async down(): Promise<void> {
        this.addSql('drop table if exists "tuxify"."oauth_providers" cascade;');
        this.addSql('drop table if exists "tuxify"."users" cascade;');
    }
}
