/*
SPDX-License-Identifier: LGPL-3.0-or-later
Copyright (c) 2023 Tux Inc.
Description: Sign in with Apple (web flow, also used by the mobile app)
*/

import { createPublicKey, type JsonWebKey } from "node:crypto";
import jwt from "jsonwebtoken";

/**
 * Sign in with Apple, REST flow: required on the App Store as soon as the app
 * offers Google or GitHub sign-in (guideline 4.8). Apple posts the callback
 * (response_mode=form_post) with the code; the client secret is a short JWT
 * signed with the key of the Apple developer account; the identity (email)
 * comes from the id_token, verified with Apple's public keys.
 */

export const APPLE_ISSUER = "https://appleid.apple.com";
const AUTHORIZE_URL = "https://appleid.apple.com/auth/authorize";
const TOKEN_URL = "https://appleid.apple.com/auth/token";
const KEYS_URL = "https://appleid.apple.com/auth/keys";
/** Apple's signing keys change rarely: fetched again after an hour. */
const KEYS_TTL_MS = 60 * 60 * 1000;

export interface AppleConfig {
    /** Services ID (web sign-in), e.g. com.example.tuxify.signin */
    clientId: string;
    teamId: string;
    /** Id of the Sign in with Apple key (.p8) */
    keyId: string;
    /** Content of the .p8 key (PEM) */
    privateKey: string;
}

/** Form posted by Apple to the callback. */
export interface AppleCallbackBody {
    code?: string;
    state?: string;
    /** JSON, first sign-in only: { name: { firstName, lastName }, email } */
    user?: string;
    error?: string;
}

export interface AppleIdentity {
    email: string;
    name: string;
    tokens: { accessToken: string; refreshToken: string };
}

type Fetch = typeof globalThis.fetch;

export class AppleSignIn {
    private keys?: { at: number; keys: (JsonWebKey & { kid?: string })[] };

    constructor(
        private readonly config: AppleConfig,
        private readonly redirectUri: string,
        private readonly fetchFn: Fetch = globalThis.fetch,
        private readonly now: () => number = Date.now,
    ) {}

    authorizationUrl(state: string): string {
        const url = new URL(AUTHORIZE_URL);
        url.search = new URLSearchParams({
            response_type: "code",
            response_mode: "form_post",
            client_id: this.config.clientId,
            redirect_uri: this.redirectUri,
            scope: "name email",
            state,
        }).toString();
        return url.toString();
    }

    /** Client secret: ES256 JWT signed with the account key, valid 5 minutes. */
    clientSecret(): string {
        return jwt.sign({}, this.config.privateKey, {
            algorithm: "ES256",
            keyid: this.config.keyId,
            issuer: this.config.teamId,
            audience: APPLE_ISSUER,
            subject: this.config.clientId,
            expiresIn: "5m",
        });
    }

    /** Code -> tokens -> verified identity of the user. */
    async identify(body: AppleCallbackBody): Promise<AppleIdentity> {
        if (body.error || !body.code) {
            throw new Error(`Apple sign-in failed: ${body.error ?? "no code"}`);
        }
        const response = await this.fetchFn(TOKEN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                client_id: this.config.clientId,
                client_secret: this.clientSecret(),
                code: body.code,
                grant_type: "authorization_code",
                redirect_uri: this.redirectUri,
            }),
        });
        if (!response.ok) {
            throw new Error(`Apple token endpoint answered ${response.status}`);
        }
        const tokens = (await response.json()) as {
            id_token?: string;
            access_token?: string;
            refresh_token?: string;
        };
        const claims = await this.verifyIdToken(tokens.id_token ?? "");
        if (!claims.email) throw new Error("Apple did not give an email");
        return {
            email: claims.email,
            name: AppleSignIn.nameOf(body.user, claims.email),
            tokens: {
                accessToken: tokens.access_token ?? "",
                refreshToken: tokens.refresh_token ?? "",
            },
        };
    }

    /** Checks the signature (Apple keys), issuer, audience and expiry. */
    async verifyIdToken(
        idToken: string,
    ): Promise<{ email?: string; sub: string }> {
        const decoded = jwt.decode(idToken, { complete: true });
        const kid = decoded?.header?.kid;
        const jwk = (await this.publicKeys()).find((key) => key.kid === kid);
        if (!jwk) throw new Error("Unknown Apple signing key");
        const key = createPublicKey({ key: jwk, format: "jwk" });
        return jwt.verify(idToken, key, {
            algorithms: ["RS256"],
            issuer: APPLE_ISSUER,
            audience: this.config.clientId,
        }) as { email?: string; sub: string };
    }

    private async publicKeys(): Promise<(JsonWebKey & { kid?: string })[]> {
        if (this.keys && this.now() - this.keys.at < KEYS_TTL_MS) {
            return this.keys.keys;
        }
        const response = await this.fetchFn(KEYS_URL);
        if (!response.ok) {
            throw new Error(`Apple keys endpoint answered ${response.status}`);
        }
        const { keys } = (await response.json()) as {
            keys: (JsonWebKey & { kid?: string })[];
        };
        this.keys = { at: this.now(), keys };
        return keys;
    }

    /**
     * Apple sends the name only at the first sign-in (user field); otherwise,
     * the part of the email before @ (the account already exists then).
     */
    static nameOf(user: string | undefined, email: string): string {
        try {
            const { firstName, lastName } =
                JSON.parse(user ?? "{}")?.name ?? {};
            const full = [firstName, lastName].filter(Boolean).join(" ").trim();
            if (full) return full;
        } catch {
            // malformed: fall back to the email
        }
        return (
            email
                .split("@")[0]
                .replace(/[^\p{L}\d'.\s-]/gu, " ")
                .trim() || "Apple user"
        );
    }
}
