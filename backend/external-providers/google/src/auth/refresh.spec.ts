// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { of, throwError } from "rxjs";
import { REFRESH_REVOKED } from "@tuxify/common";
import { OAuthClass } from "./classes/oauth.class.js";

describe("Google token refresh", () => {
    const entity = {
        id: 1,
        provider: "google",
        userId: 7,
        accessToken: "old",
        refreshToken: "refresh",
    } as any;
    const oauth = (post: () => any) =>
        new OAuthClass(
            { id: "id", secret: "secret" },
            "https://api.example.com",
            { post } as any,
        );

    it("returns the new access token and keeps the refresh token Google did not renew", async () => {
        const result = await oauth(() =>
            of({ data: { access_token: "new" } }),
        ).refreshTokens(entity);
        expect(result).toMatchObject({
            accessToken: "new",
            refreshToken: "refresh",
        });
    });

    it("reports a revoked refresh token (invalid_grant)", async () => {
        const error = {
            response: { status: 400, data: { error: "invalid_grant" } },
        };
        await expect(
            oauth(() => throwError(() => error)).refreshTokens(entity),
        ).resolves.toBe(REFRESH_REVOKED);
    });

    it("throws on any other failure, so that the link is kept", async () => {
        const error = {
            response: { status: 503, data: { error: "backend_error" } },
        };
        await expect(
            oauth(() => throwError(() => error)).refreshTokens(entity),
        ).rejects.toBe(error);
    });
});
