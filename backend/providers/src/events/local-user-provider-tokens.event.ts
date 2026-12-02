// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
