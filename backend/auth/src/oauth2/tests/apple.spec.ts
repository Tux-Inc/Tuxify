// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// Sign in with Apple with real keys generated for the test: the client secret
// (ES256, account key) and the id_token (RS256, Apple key served as a JWKS).
import { generateKeyPairSync } from "node:crypto";
import jwt from "jsonwebtoken";
import { APPLE_ISSUER, AppleSignIn } from "../apple.js";

const accountKey = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const appleKey = generateKeyPairSync("rsa", { modulusLength: 2048 });
const config = {
    clientId: "com.example.tuxify.signin",
    teamId: "TEAM123456",
    keyId: "KEY1234567",
    privateKey: accountKey.privateKey
        .export({ type: "pkcs8", format: "pem" })
        .toString(),
};
const REDIRECT = "https://tuxify.example/api/auth/ext/apple/callback";

/** id_token as Apple would sign it. */
const idToken = (claims: Record<string, unknown>, kid = "apple-key-1") =>
    jwt.sign(
        { email: "jane@privaterelay.appleid.com", sub: "001.abc", ...claims },
        appleKey.privateKey,
        {
            algorithm: "RS256",
            keyid: kid,
            issuer: APPLE_ISSUER,
            audience: config.clientId,
            expiresIn: "10m",
        },
    );

/** Apple's endpoints: token (answers with `token`) and keys. */
function fakeApple(token: string) {
    const calls: { url: string; body?: URLSearchParams }[] = [];
    const fetchFn = (async (url: string, init?: RequestInit) => {
        calls.push({ url, body: init?.body as URLSearchParams });
        if (url.endsWith("/auth/keys")) {
            const jwk = appleKey.publicKey.export({ format: "jwk" });
            return Response.json({
                keys: [{ ...jwk, kid: "apple-key-1", alg: "RS256" }],
            });
        }
        return Response.json({
            id_token: token,
            access_token: "apple-access",
            refresh_token: "apple-refresh",
        });
    }) as unknown as typeof fetch;
    return { calls, fetchFn };
}

describe("Sign in with Apple", () => {
    it("sends the user to Apple with form_post and the name and email scopes", () => {
        const url = new URL(
            new AppleSignIn(config, REDIRECT).authorizationUrl("st"),
        );
        expect(url.origin + url.pathname).toBe(
            "https://appleid.apple.com/auth/authorize",
        );
        expect(Object.fromEntries(url.searchParams)).toEqual({
            response_type: "code",
            response_mode: "form_post",
            client_id: config.clientId,
            redirect_uri: REDIRECT,
            scope: "name email",
            state: "st",
        });
    });

    it("signs the client secret with the account key (ES256)", () => {
        const secret = new AppleSignIn(config, REDIRECT).clientSecret();
        const decoded = jwt.verify(secret, accountKey.publicKey, {
            algorithms: ["ES256"],
            complete: true,
        }) as unknown as {
            header: { kid: string };
            payload: Record<string, unknown>;
        };
        expect(decoded.header.kid).toBe(config.keyId);
        expect(decoded.payload).toMatchObject({
            iss: config.teamId,
            sub: config.clientId,
            aud: APPLE_ISSUER,
        });
        expect(Number(decoded.payload.exp) - Number(decoded.payload.iat)).toBe(
            300,
        );
    });

    it("exchanges the code and reads the verified identity", async () => {
        const { calls, fetchFn } = fakeApple(idToken({}));
        const apple = new AppleSignIn(config, REDIRECT, fetchFn);
        const identity = await apple.identify({
            code: "the-code",
            user: JSON.stringify({
                name: { firstName: "Jane", lastName: "Doe" },
            }),
        });
        expect(identity).toEqual({
            email: "jane@privaterelay.appleid.com",
            name: "Jane Doe",
            tokens: {
                accessToken: "apple-access",
                refreshToken: "apple-refresh",
            },
        });
        const tokenCall = calls.find((c) => c.url.endsWith("/auth/token"));
        expect(tokenCall.body.get("grant_type")).toBe("authorization_code");
        expect(tokenCall.body.get("code")).toBe("the-code");
        expect(tokenCall.body.get("redirect_uri")).toBe(REDIRECT);
    });

    it("names the user after the email when Apple does not send the name", async () => {
        const { fetchFn } = fakeApple(idToken({}));
        const identity = await new AppleSignIn(
            config,
            REDIRECT,
            fetchFn,
        ).identify({
            code: "c",
        });
        expect(identity.name).toBe("jane");
        expect(AppleSignIn.nameOf("not json", "a.b_c+d@x.com")).toBe("a.b c d");
    });

    it("refuses an id_token for another app, from an unknown key, or without code", async () => {
        const otherAudience = jwt.sign(
            { email: "x@y.z" },
            appleKey.privateKey,
            {
                algorithm: "RS256",
                keyid: "apple-key-1",
                issuer: APPLE_ISSUER,
                audience: "com.someone.else",
                expiresIn: "10m",
            },
        );
        await expect(
            new AppleSignIn(
                config,
                REDIRECT,
                fakeApple(otherAudience).fetchFn,
            ).identify({ code: "c" }),
        ).rejects.toThrow(/audience/);
        await expect(
            new AppleSignIn(
                config,
                REDIRECT,
                fakeApple(idToken({}, "other-kid")).fetchFn,
            ).identify({
                code: "c",
            }),
        ).rejects.toThrow("Unknown Apple signing key");
        await expect(
            new AppleSignIn(
                config,
                REDIRECT,
                fakeApple(idToken({})).fetchFn,
            ).identify({
                error: "user_cancelled_authorize",
            }),
        ).rejects.toThrow("user_cancelled_authorize");
    });

    it("keeps Apple's keys for an hour", async () => {
        const { calls, fetchFn } = fakeApple(idToken({}));
        let now = 0;
        const apple = new AppleSignIn(config, REDIRECT, fetchFn, () => now);
        await apple.identify({ code: "a" });
        await apple.identify({ code: "b" });
        now = 60 * 60 * 1000;
        await apple.identify({ code: "c" });
        expect(calls.filter((c) => c.url.endsWith("/auth/keys"))).toHaveLength(
            2,
        );
    });
});
