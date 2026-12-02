/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: local-user-provider-tokens.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for local user provider tokens

Copyright (c) 2023 Tux Inc.
*/

/* The class LocalUserProviderTokensDto represents the tokens associated with a
local user provider. */
export class LocalUserProviderTokensDto {
    public readonly userId: number;
    public readonly provider: string;
    public readonly accessToken: string;
    public readonly refreshToken: string;
}
