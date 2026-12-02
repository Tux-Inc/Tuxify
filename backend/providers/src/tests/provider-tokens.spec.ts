// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Provider tokens (RAPPORT S12, S13): encrypted at rest, and a link is only removed
// when the provider says that the refresh token is revoked.
import { randomBytes } from "crypto";
import { Observable, of, throwError } from "rxjs";
import { REFRESH_REVOKED } from "@tuxify/common";
import { ProvidersService } from "../providers.service.js";
import { encryptedToken } from "../entities/token.transformer.js";

const KEY = randomBytes(32).toString("base64");

const entity = (overrides: Record<string, unknown> = {}) => ({
    id: 1,
    provider: "google",
    userId: 7,
    accessToken: "old-access",
    refreshToken: "old-refresh",
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...overrides,
});

describe("provider tokens", () => {
    let answer: () => Observable<unknown>;
    let sent: string[];
    let deleted: unknown[];
    let saved: any[];
    let rows: any[];
    let service: ProvidersService;

    beforeEach(() => {
        process.env.TOKENS_ENCRYPTION_KEY = KEY;
        sent = [];
        deleted = [];
        saved = [];
        rows = [entity()];
        const repository = {
            findOne: async () => rows[0],
            find: async () => rows,
            save: async (value: any) => (saved.push(value), value),
            delete: async (criteria: unknown) => deleted.push(criteria),
        };
        const nats = {
            send: (pattern: string) => (sent.push(pattern), answer()),
            emit: () => of(undefined),
        };
        service = new ProvidersService(repository as any, nats as any);
    });

    const getTokens = () =>
        service.getTokens({ provider: "google", userId: 7 });

    it("saves the refreshed tokens", async () => {
        answer = () =>
            of(
                entity({
                    accessToken: "new-access",
                    refreshToken: "new-refresh",
                }),
            );
        const tokens = await getTokens();
        expect(tokens.accessToken).toBe("new-access");
        expect(saved[0]).toMatchObject({
            accessToken: "new-access",
            refreshToken: "new-refresh",
        });
        expect(deleted).toHaveLength(0);
    });

    it("keeps the previous refresh token when the provider returns none (Google)", async () => {
        answer = () =>
            of(entity({ accessToken: "new-access", refreshToken: undefined }));
        await getTokens();
        expect(saved[0]).toMatchObject({
            accessToken: "new-access",
            refreshToken: "old-refresh",
        });
    });

    it("removes the link only when the provider says the refresh token is revoked", async () => {
        answer = () => of(REFRESH_REVOKED);
        await expect(getTokens()).rejects.toThrow(/linked again/);
        expect(deleted).toEqual([{ id: 1 }]);
    });

    it("keeps the link when the refresh fails for another reason", async () => {
        answer = () => throwError(() => new Error("ECONNRESET"));
        await expect(getTokens()).rejects.toThrow();
        answer = () => of({ accessToken: "" });
        await expect(getTokens()).rejects.toThrow(/Could not refresh/);
        answer = () => of(null);
        await expect(getTokens()).rejects.toThrow(/Could not refresh/);
        expect(deleted).toHaveLength(0);
        expect(saved).toHaveLength(0);
    });

    it("does not try to refresh a link without refresh token (e.g. GitHub)", async () => {
        rows = [entity({ provider: "github", refreshToken: null })];
        answer = () => of(REFRESH_REVOKED);
        const tokens = await service.getTokens({
            provider: "github",
            userId: 7,
        });
        expect(tokens.accessToken).toBe("old-access");
        expect(sent).toHaveLength(0);
        expect(deleted).toHaveLength(0);
    });

    it("skips a user whose tokens cannot be refreshed instead of failing the whole list", async () => {
        rows = [entity({ id: 1, userId: 1 }), entity({ id: 2, userId: 2 })];
        let call = 0;
        answer = () =>
            ++call === 1
                ? throwError(() => new Error("timeout"))
                : of(entity({ id: 2, userId: 2, accessToken: "ok" }));
        const all = await service.getAllTokens("google");
        expect(all.map((e) => e.userId)).toEqual([2]);
    });

    describe("encryption at rest", () => {
        it("stores ciphertext and reads back the token", () => {
            const stored = encryptedToken.to("ya29.access-token");
            expect(stored).toMatch(/^v1\./);
            expect(stored).not.toContain("ya29");
            expect(encryptedToken.from(stored)).toBe("ya29.access-token");
            expect(encryptedToken.to(null)).toBeNull();
            expect(encryptedToken.from(null)).toBeNull();
        });

        it("refuses to store tokens without a valid key", () => {
            delete process.env.TOKENS_ENCRYPTION_KEY;
            expect(() => encryptedToken.to("token")).toThrow(
                /TOKENS_ENCRYPTION_KEY is not set/,
            );
            process.env.TOKENS_ENCRYPTION_KEY =
                randomBytes(16).toString("base64");
            expect(() => encryptedToken.to("token")).toThrow(/32 bytes/);
        });

        it("cannot read tokens with another key or stored in clear", () => {
            const stored = encryptedToken.to("token");
            process.env.TOKENS_ENCRYPTION_KEY =
                randomBytes(32).toString("base64");
            expect(() => encryptedToken.from(stored)).toThrow();
            expect(() => encryptedToken.from("plain-token")).toThrow();
        });
    });
});

describe("token expiry (no refresh while the access token is valid)", () => {
    const inMinutes = (minutes: number) =>
        new Date(Date.now() + minutes * 60_000);
    let sent: string[];
    let saved: any[];
    let rows: any[];
    let service: ProvidersService;

    beforeEach(() => {
        process.env.TOKENS_ENCRYPTION_KEY = KEY;
        sent = [];
        saved = [];
        const repository = {
            findOne: async () => rows[0],
            save: async (value: any) => (saved.push(value), value),
        };
        const nats = {
            send: (pattern: string) => (
                sent.push(pattern),
                of(
                    entity({
                        accessToken: "refreshed",
                        expiresAt: inMinutes(60).toISOString(),
                    }),
                )
            ),
            emit: (pattern: string) => (sent.push(pattern), of(undefined)),
        };
        service = new ProvidersService(repository as any, nats as any);
    });

    it("returns the stored token without calling the provider while it is valid", async () => {
        rows = [entity({ expiresAt: inMinutes(30) })];
        const tokens = await service.getTokens({
            provider: "google",
            userId: 7,
        });
        expect(tokens.accessToken).toBe("old-access");
        expect(sent).toHaveLength(0);
        expect(saved).toHaveLength(0);
    });

    it("refreshes a token that expires within 5 minutes, and stores the new expiry", async () => {
        rows = [entity({ expiresAt: inMinutes(2) })];
        const tokens = await service.getTokens({
            provider: "google",
            userId: 7,
        });
        expect(tokens.accessToken).toBe("refreshed");
        expect(sent).toEqual(["provider.google.refresh"]);
        expect(saved[0].expiresAt.getTime()).toBeGreaterThan(
            inMinutes(55).getTime(),
        );
    });

    it("refreshes when the expiry is unknown (links created before expiry was stored)", async () => {
        rows = [entity({ expiresAt: null })];
        await service.getTokens({ provider: "google", userId: 7 });
        expect(sent).toEqual(["provider.google.refresh"]);
    });

    it("asks the provider services for their catalog when it starts", () => {
        service.onApplicationBootstrap();
        expect(sent).toEqual(["providers.catalog.request"]);
    });
});
