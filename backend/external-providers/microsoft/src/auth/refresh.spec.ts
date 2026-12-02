// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { REFRESH_REVOKED } from "@tuxify/common";
import { AuthService } from "./auth.service.js";

describe("Microsoft token refresh", () => {
    const entity = {
        id: 1,
        provider: "microsoft",
        userId: 7,
        accessToken: "old",
        refreshToken: "refresh",
    } as any;
    const service = (outcome: () => Promise<unknown>) =>
        new AuthService({ post: () => ({ toPromise: outcome }) } as any);

    it("returns the new tokens", async () => {
        const result = await service(async () => ({
            data: { access_token: "new", refresh_token: "r2" },
        })).refreshTokens(entity);
        expect(result).toMatchObject({
            accessToken: "new",
            refreshToken: "r2",
        });
    });

    it("reports a revoked refresh token (invalid_grant)", async () => {
        const error = {
            message: "400",
            response: { data: { error: "invalid_grant" } },
        };
        await expect(
            service(() => Promise.reject(error)).refreshTokens(entity),
        ).resolves.toBe(REFRESH_REVOKED);
    });

    it("throws on any other failure, so that the link is kept", async () => {
        const error = {
            message: "timeout",
            response: { data: { error: "temporarily_unavailable" } },
        };
        await expect(
            service(() => Promise.reject(error)).refreshTokens(entity),
        ).rejects.toThrow("timeout");
    });
});
