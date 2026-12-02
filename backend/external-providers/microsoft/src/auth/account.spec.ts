// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { of, throwError } from "rxjs";
import { AuthService } from "./auth.service.js";

describe("Microsoft linked account", () => {
    const build = (get: () => any) =>
        new AuthService({
            post: () => ({
                toPromise: async () => ({
                    data: {
                        access_token: "at",
                        refresh_token: "rt",
                        expires_in: 3599,
                    },
                }),
            }),
            get,
        } as any);

    it("stores the email of the linked account", async () => {
        const added = await build(() =>
            of({ data: { mail: null, userPrincipalName: "Jane@Contoso.com" } }),
        ).addProviderCallback({
            provider: "microsoft",
            code: "c",
            state: "s",
            userId: 7,
        });
        expect(added).toMatchObject({
            userId: 7,
            accessToken: "at",
            refreshToken: "rt",
            accountId: "jane@contoso.com",
        });
        // the expiry is stored so that the token is only refreshed when needed
        expect(new Date(added.expiresAt!).getTime()).toBeGreaterThan(
            Date.now() + 3500_000,
        );
    });

    it("still links the account when the email cannot be read", async () => {
        const added = await build(() =>
            throwError(() => new Error("401")),
        ).addProviderCallback({
            provider: "microsoft",
            code: "c",
            state: "s",
            userId: 7,
        });
        expect(added.accountId).toBeNull();
    });
});
