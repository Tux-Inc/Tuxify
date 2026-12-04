// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/** Request to link a provider account to a user. */
export class AddProvider {
    provider: string;
    userId: number;
    /** OAuth state created and checked by the gateway: providers must send it as is. */
    state: string;
}

/** OAuth callback received after the user authorised a provider. */
export class AddProviderCallback {
    public readonly provider: string;
    public readonly code: string;
    public readonly state: string;
    /** User who started the linking, taken by the gateway from the verified state. */
    public readonly userId: number;
}

/** Tokens obtained once a provider account is linked to a user. */
export class AddedProvider {
    public readonly accessToken: string;
    public readonly refreshToken: string;
    public readonly userId: number;
    /**
     * Identifier of the linked account on the provider side (email for Google and
     * Microsoft, login for GitHub), used to match incoming notifications to a user.
     * Null when it could not be read.
     */
    public readonly accountId?: string | null;
    /** When the access token expires (ISO date), if the provider says so. */
    public readonly expiresAt?: string | null;
}

/** Finds the link of a provider account (e.g. the Gmail address of a push notification). */
export class FindProviderByAccount {
    provider: string;
    /** As stored in the link: lowercase email for Google and Microsoft, login for GitHub. */
    accountId: string;
}

/** Request to unlink a provider account from a user. */
export class RemoveProvider {
    provider: string;
    userId: number;
}

/** Request for the tokens of a user for a given provider. */
export class ProviderRequestTokens {
    constructor(
        public readonly provider: string,
        public readonly userId: number,
    ) {}
}

/** Profile and tokens returned by a provider after an OAuth login. */
export class ProviderUserInfos {
    constructor(
        public readonly provider: string,
        public readonly email: string,
        public readonly name: string,
        public readonly accessToken: string,
        public readonly refreshToken: string,
    ) {}
}

/** Tokens of a user for a provider. */
export class UserProviderTokens {
    constructor(
        public readonly accessToken: string,
        public readonly refreshToken: string | null,
        public readonly userId: number,
    ) {}
}

/** Stored link between a user and a provider, as sent over NATS. */
export class ProviderEntity {
    id: number;
    provider: string;
    accessToken: string;
    /** Null when the provider gives no refresh token (e.g. GitHub tokens that do not expire). */
    refreshToken: string | null;
    userId: number;
    accountId?: string | null;
    /** When the access token expires; null when unknown (always refreshed). */
    expiresAt?: Date | string | null;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Answer of `provider.<name>.refresh` when the provider says that the refresh token
 * is revoked or expired for good (e.g. OAuth `invalid_grant`). Only this answer
 * removes a link; any other failure is an error and the link is kept.
 */
export interface RefreshRevoked {
    readonly revoked: true;
}

export const REFRESH_REVOKED: RefreshRevoked = { revoked: true };

export function isRefreshRevoked(value: unknown): value is RefreshRevoked {
    return (
        typeof value === "object" &&
        value !== null &&
        (value as RefreshRevoked).revoked === true
    );
}

/** ISO date in `seconds` seconds, or null when the provider gave no lifetime. */
export function expiresInSeconds(
    seconds: unknown,
    now: number = Date.now(),
): string | null {
    const value = Number(seconds);
    return Number.isFinite(value) && value > 0
        ? new Date(now + value * 1000).toISOString()
        : null;
}
