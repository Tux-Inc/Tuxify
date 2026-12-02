// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

/* The class LocalUserProviderTokensDto represents the tokens associated with a
local user provider. */
export class LocalUserProviderTokensDto {
    public readonly userId: number;
    public readonly provider: string;
    public readonly accessToken: string;
    public readonly refreshToken: string;
}
