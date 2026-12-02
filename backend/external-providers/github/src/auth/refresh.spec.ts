// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { of } from "rxjs";
import { REFRESH_REVOKED } from "@tuxify/common";
import { OAuthClass } from "./classes/oauth.class.js";

describe("GitHub token refresh", () => {
    const entity = {
        id: 1,
        provider: "github",
        userId: 7,
        accessToken: "old",
        refreshToken: "refresh",
    } as any;
    let calls: { url: string; body: string }[];
    const oauth = (data: unknown) =>
        new OAuthClass(
            { id: "id", secret: "secret" },
            "https://api.example.com",
            {
                post: (url: string, body: string) => (
                    calls.push({ url, body }),
                    of({ data })
                ),
            } as any,
        );

    beforeEach(() => {
        calls = [];
        process.env.GH_CLIENT_SECRET = "gh-secret";
    });

    it("sends the secrets in the body, not in the URL", async () => {
        await oauth({
            access_token: "new",
            refresh_token: "new-refresh",
        }).refreshTokens(entity);
        expect(calls[0].url).not.toContain("gh-secret");
        expect(calls[0].url).not.toContain("refresh");
        expect(calls[0].body).toContain("client_secret=gh-secret");
        expect(calls[0].body).toContain("refresh_token=refresh");
    });

    it("returns the new tokens", async () => {
        const result = await oauth({
            access_token: "new",
            refresh_token: "new-refresh",
        }).refreshTokens(entity);
        expect(result).toMatchObject({
            accessToken: "new",
            refreshToken: "new-refresh",
        });
    });

    it("reports a revoked refresh token (bad_refresh_token)", async () => {
        await expect(
            oauth({ error: "bad_refresh_token" }).refreshTokens(entity),
        ).resolves.toBe(REFRESH_REVOKED);
    });

    it("throws on any other error, so that the link is kept", async () => {
        await expect(
            oauth({ error: "incorrect_client_credentials" }).refreshTokens(
                entity,
            ),
        ).rejects.toThrow(/incorrect_client_credentials/);
    });
});
