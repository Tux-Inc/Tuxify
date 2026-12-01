/*
File Name: provider.entity.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: The ProviderEntity class represents a provider entity with various properties such as id,
             provider name, access token, refresh token, user id, creation timestamp, and update timestamp.
Copyright (c) 2023 Tux Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the 'Software'), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { encryptedToken } from "./token.transformer";

@Entity("flow_providers")
@Index("UQ_flow_providers_provider_user", ["provider", "userId"], {
    unique: true,
})
@Index("IDX_flow_providers_provider_account", ["provider", "accountId"])
/* The ProviderEntity class represents a provider entity with various properties
such as id, provider name, access token, refresh token, user id, creation
timestamp, and update timestamp. */
export class ProviderEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    provider: string;

    /** Encrypted at rest (see token.transformer). */
    @Column({ transformer: encryptedToken })
    accessToken: string;

    /** Encrypted at rest. Null when the provider gives none (e.g. GitHub tokens that do not expire). */
    @Column({ type: "varchar", nullable: true, transformer: encryptedToken })
    refreshToken: string | null;

    @Column()
    userId: number;

    /** Account on the provider side (email or login), to match incoming notifications. */
    @Column({ type: "varchar", nullable: true })
    accountId: string | null;

    /** Expiry of the access token: tokens are only refreshed when it is close. */
    @Column({ type: "timestamptz", nullable: true })
    expiresAt: Date | null;

    @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}
