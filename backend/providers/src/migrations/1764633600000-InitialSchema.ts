// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Schema of the provider links. Written to be idempotent: databases created by
 * the previous `synchronize: true` already have the table and are left as is,
 * apart from the indexes added here.
 */
export class InitialSchema1764633600000 implements MigrationInterface {
    name = "InitialSchema1764633600000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "flow_providers" (
        "id" SERIAL PRIMARY KEY,
        "provider" character varying NOT NULL,
        "accessToken" character varying NOT NULL,
        "refreshToken" character varying,
        "userId" integer NOT NULL,
        "accountId" character varying,
        "expiresAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`);
        // columns added after the first schema (accountId, expiresAt, nullable refreshToken)
        await queryRunner.query(
            `ALTER TABLE "flow_providers" ADD COLUMN IF NOT EXISTS "accountId" character varying`,
        );
        await queryRunner.query(
            `ALTER TABLE "flow_providers" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP WITH TIME ZONE`,
        );
        await queryRunner.query(
            `ALTER TABLE "flow_providers" ALTER COLUMN "refreshToken" DROP NOT NULL`,
        );
        // one link per user and provider; lookup of a link by the account (Gmail push)
        await queryRunner.query(
            `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_flow_providers_provider_user" ON "flow_providers" ("provider", "userId")`,
        );
        await queryRunner.query(
            `CREATE INDEX IF NOT EXISTS "IDX_flow_providers_provider_account" ON "flow_providers" ("provider", "accountId")`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "flow_providers"`);
    }
}
