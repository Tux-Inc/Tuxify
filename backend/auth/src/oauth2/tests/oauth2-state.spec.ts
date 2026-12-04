// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// OAuth login state (RAPPORT S5): a new random state per login, bound to the
// browser by a signed cookie, single use. Runs the real controller in a Fastify
// app with @fastify/cookie, like main.ts; the OAuth provider calls are faked.
import fastifyCookie from "@fastify/cookie";
import { Test } from "@nestjs/testing";
import { ThrottlerModule } from "@nestjs/throttler";
import { ConfigService } from "@nestjs/config";
import {
    FastifyAdapter,
    NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { APPLE_SIGN_IN, Oauth2Controller } from "../oauth2.controller.js";
import { Oauth2Service } from "../oauth2.service.js";
import { createHash } from "node:crypto";
import { APP_EXCHANGE_STORE, MemoryAppExchangeStore } from "../app-exchange.js";

const COOKIE_SECRET = "cookie-secret-for-tests";

/** The oauth_state Set-Cookie header of a response, if any. */
const stateCookieOf = (res: {
    headers: Record<string, unknown>;
}): string | undefined =>
    ([res.headers["set-cookie"]].flat().filter(Boolean) as string[]).find((c) =>
        c.startsWith("oauth_state="),
    );

describe("OAuth login state", () => {
    let app: NestFastifyApplication;
    const exchanges = new MemoryAppExchangeStore();
    const appleIdentify = vi.fn(async (_body: Record<string, unknown>) => ({
        email: "jane@privaterelay.appleid.com",
        name: "Jane",
        tokens: { accessToken: "a", refreshToken: "r" },
    }));
    const apple = {
        authorizationUrl: (state: string) =>
            `https://appleid.apple.com/auth/authorize?state=${encodeURIComponent(state)}`,
        identify: appleIdentify,
    };
    const getUserData = vi.fn(async () => ({
        name: "Jane",
        email: "jane@example.com",
        tokens: { accessToken: "a", refreshToken: "r" },
    }));
    const oauth2Service = {
        getAuthorizationUrl: (_provider: string, state: string) =>
            `https://accounts.example.com/authorize?state=${encodeURIComponent(state)}`,
        getUserData,
        login: vi.fn(async () => ["access-token", "refresh-token"]),
    };
    const config: Record<string, unknown> = {
        domain: "http://localhost:8080",
        REFRESH_COOKIE: "rf",
        "jwt.refresh.time": 604800,
        testing: true,
        "oauth2.google": { id: "id", secret: "secret" },
        "oauth2.github": { id: "id", secret: "secret" },
        "oauth2.apple": {
            clientId: "c",
            teamId: "t",
            keyId: "k",
            privateKey: "p",
        },
    };

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [
                ThrottlerModule.forRoot({
                    throttlers: [{ ttl: 60_000, limit: 1000 }],
                }),
            ],
            controllers: [Oauth2Controller],
            providers: [
                { provide: Oauth2Service, useValue: oauth2Service },
                { provide: APP_EXCHANGE_STORE, useValue: exchanges },
                { provide: APPLE_SIGN_IN, useValue: apple },
                {
                    provide: ConfigService,
                    useValue: { get: (key: string) => config[key] ?? null },
                },
            ],
        }).compile();
        app = moduleRef.createNestApplication<NestFastifyApplication>(
            new FastifyAdapter(),
        );
        await app.register(fastifyCookie as any, { secret: COOKIE_SECRET });
        await app.init();
        await app.getHttpAdapter().getInstance().ready();
    });

    afterAll(async () => {
        await app.close();
    });

    beforeEach(() => getUserData.mockClear());

    /** Starts a login and returns the state sent to the provider and the cookie set. */
    async function start(provider = "google") {
        const res = await app.inject({
            method: "GET",
            url: `/api/auth/ext/${provider}`,
        });
        expect(res.statusCode).toBe(307);
        const state = new URL(res.headers.location as string).searchParams.get(
            "state",
        );
        const setCookie = stateCookieOf(res);
        return { state, setCookie, cookie: setCookie?.split(";")[0] };
    }

    const callback = (state: string, cookie?: string, provider = "google") =>
        app.inject({
            method: "GET",
            url: `/api/auth/ext/${provider}/callback?code=the-code&state=${encodeURIComponent(state)}`,
            headers: cookie ? { cookie } : {},
        });

    it("uses a new random state for every login", async () => {
        const first = await start();
        const second = await start();
        expect(first.state).toHaveLength(43);
        expect(first.state).not.toBe(second.state);
    });

    it("sets a signed, httpOnly, SameSite=Lax cookie scoped to the callback", async () => {
        const { setCookie, state } = await start();
        expect(setCookie).toMatch(/HttpOnly/i);
        expect(setCookie).toMatch(/SameSite=Lax/i);
        expect(setCookie).toMatch(/Path=\/api\/auth\/ext\/google\/callback/);
        expect(setCookie).toMatch(/Max-Age=600/);
        // signed: the cookie value is not the raw state
        expect(setCookie).not.toContain(`oauth_state=${state};`);
    });

    it("accepts the callback in the browser that started the login", async () => {
        const { state, cookie } = await start();
        const res = await callback(state, cookie);
        // no token in the URL any more (step 2c): the refresh token is in an httpOnly cookie
        expect(res.statusCode).toBe(302);
        expect(res.headers.location).toBe("http://localhost:8080/oauth");
        const refresh = (
            [res.headers["set-cookie"]].flat().filter(Boolean) as string[]
        ).find((c) => c.startsWith("rf="));
        expect(refresh).toMatch(/HttpOnly/i);
        expect(refresh).toMatch(/SameSite=Strict/i);
        expect(refresh).toMatch(/^rf=refresh-token\.[^;]+;/); // value + signature
        expect(getUserData).toHaveBeenCalledTimes(1);
        const cleared = stateCookieOf(res);
        expect(cleared).toMatch(/Expires=Thu, 01 Jan 1970/);
    });

    it("rejects a callback without the cookie (login started by someone else)", async () => {
        const { state } = await start();
        expect((await callback(state)).statusCode).toBe(401);
        expect(getUserData).not.toHaveBeenCalled();
    });

    it("rejects a state that does not match the cookie", async () => {
        const { cookie } = await start();
        const other = await start();
        expect((await callback(other.state, cookie)).statusCode).toBe(401);
        expect(getUserData).not.toHaveBeenCalled();
    });

    it("rejects a cookie that was not signed by the server", async () => {
        const { state } = await start();
        expect((await callback(state, `oauth_state=${state}`)).statusCode).toBe(
            401,
        );
        expect(getUserData).not.toHaveBeenCalled();
    });

    describe("mobile app (system browser, one-time code, PKCE)", () => {
        const verifier = "v".repeat(20) + "-verifier-of-the-app-1234567890";
        const challenge = createHash("sha256")
            .update(verifier)
            .digest("base64url");

        /** Login from the app: start, provider callback, code from the link. */
        async function appLogin(provider = "google") {
            const res = await app.inject({
                method: "GET",
                url: `/api/auth/ext/${provider}?client=app&code_challenge=${challenge}&code_challenge_method=S256`,
            });
            expect(res.statusCode).toBe(307);
            const state = new URL(
                res.headers.location as string,
            ).searchParams.get("state");
            const cookie = ([res.headers["set-cookie"]].flat() as string[])
                .map((c) => c.split(";")[0])
                .join("; ");
            const cb = await callback(state, cookie, provider);
            return cb;
        }

        const exchange = (body: Record<string, unknown>) =>
            app.inject({
                method: "POST",
                url: "/api/auth/ext/exchange",
                payload: body,
            });

        it("sends the app a one-time code instead of the refresh cookie", async () => {
            const cb = await appLogin();
            expect(cb.statusCode).toBe(302);
            const location = new URL(cb.headers.location as string);
            expect(location.origin + location.pathname).toBe(
                "http://localhost:8080/oauth/app",
            );
            expect(location.searchParams.get("code")).toHaveLength(43);
            const setCookies = [cb.headers["set-cookie"]].flat() as string[];
            expect(setCookies.some((c) => c?.startsWith("rf="))).toBe(false);
            // the app cookie is cleared, like the state
            expect(setCookies.find((c) => c?.startsWith("oauth_app="))).toMatch(
                /Expires=Thu, 01 Jan 1970/,
            );
        });

        it("exchanges the code with the verifier for the refresh cookie, once", async () => {
            const code = new URL(
                (await appLogin()).headers.location as string,
            ).searchParams.get("code");
            const ok = await exchange({ code, code_verifier: verifier });
            expect(ok.statusCode).toBe(204);
            const refresh = (
                [ok.headers["set-cookie"]].flat() as string[]
            ).find((c) => c?.startsWith("rf="));
            expect(refresh).toMatch(/^rf=refresh-token\.[^;]+;/);
            expect(refresh).toMatch(/HttpOnly/i);
            // single use
            expect(
                (await exchange({ code, code_verifier: verifier })).statusCode,
            ).toBe(401);
        });

        it("refuses a code without the right verifier (intercepted link)", async () => {
            const code = new URL(
                (await appLogin()).headers.location as string,
            ).searchParams.get("code");
            const other = "w".repeat(43);
            expect(
                (await exchange({ code, code_verifier: other })).statusCode,
            ).toBe(401);
            // used up by the failed attempt
            expect(
                (await exchange({ code, code_verifier: verifier })).statusCode,
            ).toBe(401);
        });

        it("requires an S256 challenge to start an app login", async () => {
            for (const query of [
                "client=app",
                "client=app&code_challenge=short",
                `client=app&code_challenge=${challenge}&code_challenge_method=plain`,
            ]) {
                const res = await app.inject({
                    method: "GET",
                    url: `/api/auth/ext/google?${query}`,
                });
                expect(res.statusCode).toBe(400);
            }
        });

        it("rejects malformed exchanges", async () => {
            expect((await exchange({})).statusCode).toBe(400);
            expect(
                (await exchange({ code: "x", code_verifier: "too-short" }))
                    .statusCode,
            ).toBe(400);
            expect(
                (await exchange({ code: "unknown", code_verifier: verifier }))
                    .statusCode,
            ).toBe(401);
        });

        it("keeps the web login unchanged (no client=app)", async () => {
            const { state, cookie } = await start();
            const res = await callback(state, cookie);
            expect(res.headers.location).toBe("http://localhost:8080/oauth");
        });
    });

    describe("Sign in with Apple (form_post callback)", () => {
        /** Apple posts the code as a form, with the state. */
        const applePost = (fields: Record<string, string>, cookie?: string) =>
            app.inject({
                method: "POST",
                url: "/api/auth/ext/apple/callback",
                headers: {
                    "content-type": "application/x-www-form-urlencoded",
                    ...(cookie ? { cookie } : {}),
                },
                payload: new URLSearchParams(fields).toString(),
            });

        beforeEach(() => appleIdentify.mockClear());

        it("redirects to Apple and accepts its posted callback", async () => {
            const { state, cookie, setCookie } = await start("apple");
            expect(setCookie).toMatch(/Path=\/api\/auth\/ext\/apple\/callback/);
            const res = await applePost(
                {
                    code: "apple-code",
                    state,
                    user: '{"name":{"firstName":"Jane"}}',
                },
                cookie,
            );
            expect(res.statusCode).toBe(302);
            expect(res.headers.location).toBe("http://localhost:8080/oauth");
            expect(appleIdentify).toHaveBeenCalledWith(
                expect.objectContaining({ code: "apple-code", state }),
            );
            expect(oauth2Service.login).toHaveBeenLastCalledWith(
                "apple",
                "jane@privaterelay.appleid.com",
                "Jane",
                { accessToken: "a", refreshToken: "r" },
            );
        });

        it("refuses a posted callback whose state does not match", async () => {
            const { cookie } = await start("apple");
            const res = await applePost({ code: "c", state: "forged" }, cookie);
            expect(res.statusCode).toBe(401);
            expect(appleIdentify).not.toHaveBeenCalled();
        });

        it("answers 401 when Apple refuses the code", async () => {
            const { state, cookie } = await start("apple");
            appleIdentify.mockRejectedValueOnce(new Error("invalid_grant"));
            expect(
                (await applePost({ code: "c", state }, cookie)).statusCode,
            ).toBe(401);
        });

        it("works from the mobile app too (one-time code)", async () => {
            const verifier = "x".repeat(43);
            const challenge = createHash("sha256")
                .update(verifier)
                .digest("base64url");
            const res = await app.inject({
                method: "GET",
                url: `/api/auth/ext/apple?client=app&code_challenge=${challenge}`,
            });
            const state = new URL(
                res.headers.location as string,
            ).searchParams.get("state");
            const cookie = ([res.headers["set-cookie"]].flat() as string[])
                .map((c) => c.split(";")[0])
                .join("; ");
            const cb = await applePost({ code: "c", state }, cookie);
            expect(new URL(cb.headers.location as string).pathname).toBe(
                "/oauth/app",
            );
        });
    });
});
