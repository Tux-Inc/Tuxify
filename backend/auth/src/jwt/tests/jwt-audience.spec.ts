// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// RAPPORT S6: access tokens carry and require the configured audience.
import * as jwt from "jsonwebtoken";
import { generateKeyPairSync } from "crypto";
import { JwtService } from "../jwt.service.js";
import { TokenTypeEnum } from "../enums/token-type.enum.js";

describe("JWT audience", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", {
        modulusLength: 2048,
        privateKeyEncoding: { type: "pkcs8", format: "pem" },
        publicKeyEncoding: { type: "spki", format: "pem" },
    });
    const config: Record<string, unknown> = {
        id: "5261d0ba-6793-4525-b99a-431dce1c7fc1",
        domain: "https://tuxify.tux-inc.com",
        jwt: {
            access: { privateKey, publicKey, time: 600 },
            refresh: { secret: "refresh-secret", time: 600 },
            confirmation: { secret: "confirmation-secret", time: 600 },
            resetPassword: { secret: "reset-secret", time: 600 },
        },
    };
    const service = new JwtService(
        { get: (key: string) => config[key] } as any,
        { throwInternalError: <T>(promise: Promise<T>) => promise } as any,
    );
    const user = {
        id: 42,
        email: "jane@example.com",
        credentials: { version: 0 },
    } as any;

    it("signs access tokens for the configured domain, whatever the request Origin", async () => {
        const token = await service.generateToken(
            user,
            TokenTypeEnum.ACCESS,
            "https://evil.example",
        );
        const payload = JSON.parse(
            Buffer.from(token.split(".")[1], "base64url").toString(),
        );
        expect(payload.aud).toBe("https://tuxify.tux-inc.com");
        await expect(
            service.verifyToken(token, TokenTypeEnum.ACCESS),
        ).resolves.toMatchObject({ id: 42 });
    });

    it("rejects an access token issued for another audience or without one", async () => {
        const sign = (audience?: string) =>
            jwt.sign({ id: 42 }, privateKey, {
                algorithm: "RS256",
                issuer: config.id as string,
                subject: user.email,
                expiresIn: 600,
                ...(audience ? { audience } : {}),
            });
        await expect(
            service.verifyToken(
                sign("https://other.example"),
                TokenTypeEnum.ACCESS,
            ),
        ).rejects.toThrow();
        await expect(
            service.verifyToken(sign(), TokenTypeEnum.ACCESS),
        ).rejects.toThrow();
    });
});
