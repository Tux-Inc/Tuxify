/*
SPDX-License-Identifier: MIT
File Name: local-user-provider-tokens.event.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: The class LocalUserProviderTokens represents the tokens associated with a local user provider.
Copyright (c) 2023 Tux Inc.
*/

/* The class LocalUserProviderTokens represents the tokens associated with a local
user provider. */
export class LocalUserProviderTokens {
    public readonly userId: number;
    public readonly provider: string;
    public readonly accessToken: string;
    public readonly refreshToken: string;
    public readonly accountId?: string | null;
    public readonly expiresAt?: string | null;
}
