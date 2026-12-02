// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { of, throwError } from "rxjs";
import { OAuthClass } from "./classes/oauth.class.js";

describe("Google linked account", () => {
    const build = (get: () => any) => {
        const oauth = new OAuthClass(
            { id: "id", secret: "secret" },
            "https://api.example.com",
            { get } as any,
        );
        vi.spyOn((oauth as any).code, "getToken").mockResolvedValue({
            token: {
                access_token: "at",
                refresh_token: "rt",
                expires_in: 3599,
            },
        });
        return oauth;
    };

    it("stores the email of the linked account", async () => {
        const added = await build(() =>
            of({ data: { email: "Jane@Gmail.com" } }),
        ).getToken("code", 7);
        expect(added).toMatchObject({
            accessToken: "at",
            refreshToken: "rt",
            userId: 7,
            accountId: "jane@gmail.com",
        });
        // the expiry is stored so that the token is only refreshed when needed
        expect(new Date(added.expiresAt!).getTime()).toBeGreaterThan(
            Date.now() + 3500_000,
        );
    });

    it("still links the account when the email cannot be read", async () => {
        const added = await build(() =>
            throwError(() => new Error("403")),
        ).getToken("code", 7);
        expect(added.accountId).toBeNull();
        expect(added.accessToken).toBe("at");
    });
});
