// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { Migration } from "@mikro-orm/migrations";

const PROVIDERS = ["local", "microsoft", "google", "facebook", "github"];

const check = (providers: string[]) =>
    `alter table "tuxify"."oauth_providers" add constraint "oauth_providers_provider_check" check ("provider" in (${providers
        .map((p) => `'${p}'`)
        .join(", ")}));`;

/** Sign in with Apple: "apple" becomes a valid OAuth provider of a user. */
export class Migration20261203140000 extends Migration {
    async up(): Promise<void> {
        this.addSql(
            'alter table "tuxify"."oauth_providers" drop constraint if exists "oauth_providers_provider_check";',
        );
        this.addSql(check([...PROVIDERS, "apple"]));
    }

    async down(): Promise<void> {
        this.addSql(
            `delete from "tuxify"."oauth_providers" where "provider" = 'apple';`,
        );
        this.addSql(
            'alter table "tuxify"."oauth_providers" drop constraint if exists "oauth_providers_provider_check";',
        );
        this.addSql(check(PROVIDERS));
    }
}
