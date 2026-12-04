// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// Sessions (RAPPORT S2-S4): the refresh token only lives in a signed, httpOnly,
// SameSite=Strict cookie scoped to /api/auth. It is never in a response body,
// and refresh/logout no longer accept it from a header.
import fastifyCookie from "@fastify/cookie";
import { Test } from "@nestjs/testing";
import { ThrottlerModule } from "@nestjs/throttler";
import { ConfigService } from "@nestjs/config";
import {
    FastifyAdapter,
    NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { AuthController } from "../auth.controller.js";
import { AuthService } from "../auth.service.js";
import { UsersService } from "../../users/users.service.js";

const COOKIE_SECRET = "cookie-secret-for-tests";
const user = {
    id: 1,
    name: "Jane",
    username: "jane",
    email: "jane@example.com",
    createdAt: new Date(0),
    updatedAt: new Date(0),
};

const refreshCookieOf = (res: {
    headers: Record<string, unknown>;
}): string | undefined =>
    ([res.headers["set-cookie"]].flat().filter(Boolean) as string[]).find((c) =>
        c.startsWith("rf="),
    );

describe("Session cookie", () => {
    let app: NestFastifyApplication;
    const authService = {
        signIn: vi.fn(async () => ({
            user,
            accessToken: "access-1",
            refreshToken: "refresh-1",
        })),
        refreshTokenAccess: vi.fn(async () => ({
            user,
            accessToken: "access-2",
            refreshToken: "refresh-2",
        })),
        logout: vi.fn(async () => ({
            id: "x",
            message: "Logout successful",
        })),
    };
    const config: Record<string, unknown> = {
        REFRESH_COOKIE: "rf",
        "jwt.refresh.time": 604800,
        testing: false,
    };

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [
                ThrottlerModule.forRoot({
                    throttlers: [{ ttl: 60_000, limit: 1000 }],
                }),
            ],
            controllers: [AuthController],
            providers: [
                { provide: AuthService, useValue: authService },
                { provide: UsersService, useValue: {} },
                {
                    provide: ConfigService,
                    useValue: { get: (key: string) => config[key] },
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

    beforeEach(() => vi.clearAllMocks());

    async function signIn() {
        return app.inject({
            method: "POST",
            url: "/api/auth/sign-in",
            payload: {
                emailOrUsername: "jane@example.com",
                password: "Passw0rd!",
            },
        });
    }

    it("sign-in returns the access token and keeps the refresh token in an httpOnly cookie", async () => {
        const res = await signIn();
        expect(res.statusCode).toBe(200);
        const body = res.json();
        expect(body.accessToken).toBe("access-1");
        expect(body.user.email).toBe("jane@example.com");
        expect(body.refreshToken).toBeUndefined();
        expect(res.body).not.toContain("refresh-1");

        const cookie = refreshCookieOf(res);
        expect(cookie).toMatch(/HttpOnly/i);
        expect(cookie).toMatch(/Secure/i);
        expect(cookie).toMatch(/SameSite=Strict/i);
        expect(cookie).toMatch(/Path=\/api\/auth(;|$)/);
        expect(cookie).toMatch(/Max-Age=604800/);
        expect(cookie).not.toContain("rf=refresh-1;"); // signed
    });

    it("refresh-access reads the cookie and rotates it", async () => {
        const cookie = refreshCookieOf(await signIn())!.split(";")[0];
        const res = await app.inject({
            method: "POST",
            url: "/api/auth/refresh-access",
            headers: { cookie },
        });
        expect(res.statusCode).toBe(200);
        expect(authService.refreshTokenAccess).toHaveBeenCalledWith(
            "refresh-1",
            undefined,
        );
        expect(res.json().accessToken).toBe("access-2");
        expect(res.json().refreshToken).toBeUndefined();
        expect(refreshCookieOf(res)).toMatch(/HttpOnly/i);
    });

    it("refresh-access no longer accepts a refresh token from the Authorization header", async () => {
        const res = await app.inject({
            method: "POST",
            url: "/api/auth/refresh-access",
            headers: { authorization: "Bearer refresh-1" },
        });
        expect(res.statusCode).toBe(401);
        expect(authService.refreshTokenAccess).not.toHaveBeenCalled();
    });

    it("refresh-access rejects a cookie that was not signed by the server", async () => {
        const res = await app.inject({
            method: "POST",
            url: "/api/auth/refresh-access",
            headers: { cookie: "rf=refresh-1" },
        });
        expect(res.statusCode).toBe(401);
        expect(authService.refreshTokenAccess).not.toHaveBeenCalled();
    });

    it("logout revokes the refresh token of the cookie and clears it", async () => {
        const cookie = refreshCookieOf(await signIn())!.split(";")[0];
        const res = await app.inject({
            method: "POST",
            url: "/api/auth/logout",
            headers: { cookie },
        });
        expect(res.statusCode).toBe(200);
        expect(authService.logout).toHaveBeenCalledWith("refresh-1");
        expect(refreshCookieOf(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    });
});
