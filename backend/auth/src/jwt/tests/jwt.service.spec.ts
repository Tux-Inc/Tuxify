/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: jwt.service.spec.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: JWT service test file

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { promisify } from "util";
import { sign } from "jsonwebtoken";
import { config } from "../../config/index.js";
import { faker } from "@faker-js/faker";
import { JwtService } from "../jwt.service.js";
import { ConfigModule } from "@nestjs/config";
import { isJWT, isUUID } from "class-validator";
import { Test, TestingModule } from "@nestjs/testing";
import { TokenTypeEnum } from "../enums/token-type.enum.js";
import { CommonModule } from "../../common/common.module.js";
import { validationSchema } from "../../config/config.schema.js";
import { IUser } from "../../users/interfaces/user.interface.js";
import { IEmailToken } from "../interfaces/email-token.interface.js";
import { IAccessToken } from "../interfaces/access-token.interface.js";
import { IRefreshToken } from "../interfaces/refresh-token.interface.js";

describe("JwtService", () => {
    let service: JwtService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            imports: [
                ConfigModule.forRoot({
                    isGlobal: true,
                    validationSchema,
                    load: [config],
                }),
                CommonModule,
            ],
            providers: [JwtService, CommonModule],
        }).compile();

        service = module.get<JwtService>(JwtService);
    });

    const user = {
        id: 1,
        email: faker.internet.email().toLowerCase(),
        credentials: {
            version: 2,
        },
    } as IUser;

    describe("access tokens", () => {
        let token: string;

        it("should generate a token", async () => {
            token = await service.generateToken(user, TokenTypeEnum.ACCESS);
            expect(token).toBeDefined();
            expect(isJWT(token)).toBe(true);
        });

        it("should verify a token", async () => {
            const decoded = await service.verifyToken<IAccessToken>(
                token,
                TokenTypeEnum.ACCESS,
            );
            expect(decoded).toBeDefined();
            expect(decoded.id).toEqual(user.id);
            expect(decoded.sub).toEqual(user.email);
            expect(decoded.aud).toEqual(process.env.NESTSV_AUTH_DOMAIN);
            expect(decoded.iss).toEqual(process.env.NESTSV_AUTH_ID);
            expect(decoded.iat).toBeDefined();
            expect(decoded.exp).toBeDefined();
        });

        it("should throw an error if the token is invalid", async () => {
            const invalidToken = token + "invalid";
            await expect(
                service.verifyToken<IAccessToken>(
                    invalidToken,
                    TokenTypeEnum.ACCESS,
                ),
            ).rejects.toThrow("Invalid token");
        });

        it("should throw an error if the token is expired", async () => {
            const expiredToken = sign(
                {
                    id: user.id,
                    version: user.credentials.version,
                },
                process.env.JWT_CONFIRMATION_SECRET,
                {
                    expiresIn: 1,
                    issuer: process.env.NESTSV_AUTH_ID,
                    audience: process.env.NESTSV_AUTH_DOMAIN,
                    subject: user.email,
                },
            );
            const timeout = promisify(setTimeout);
            await timeout(1001);
            await expect(
                service.verifyToken<IEmailToken>(
                    expiredToken,
                    TokenTypeEnum.CONFIRMATION,
                ),
            ).rejects.toThrow("Token expired");
        });
    });

    describe("refresh tokens", () => {
        let token: string;

        it("should generate a token", async () => {
            token = await service.generateToken(user, TokenTypeEnum.REFRESH);
            expect(token).toBeDefined();
            expect(isJWT(token)).toBe(true);
        });

        it("should verify a token", async () => {
            const decoded = await service.verifyToken<IRefreshToken>(
                token,
                TokenTypeEnum.REFRESH,
            );
            expect(decoded).toBeDefined();
            expect(decoded.id).toEqual(user.id);
            expect(decoded.version).toEqual(user.credentials.version);
            expect(decoded.tokenId).toBeDefined();
            expect(isUUID(decoded.tokenId)).toBe(true);
            expect(decoded.sub).toEqual(user.email);
            expect(decoded.aud).toEqual(process.env.NESTSV_AUTH_DOMAIN);
            expect(decoded.iss).toEqual(process.env.NESTSV_AUTH_ID);
            expect(decoded.iat).toBeDefined();
            expect(decoded.exp).toBeDefined();
        });

        it("should throw an error if the token is invalid", async () => {
            const invalidToken = token + "invalid";
            await expect(
                service.verifyToken<IRefreshToken>(
                    invalidToken,
                    TokenTypeEnum.REFRESH,
                ),
            ).rejects.toThrow("Invalid token");
        });
    });

    describe("confirmation tokens", () => {
        let token: string;

        it("should generate a token", async () => {
            token = await service.generateToken(
                user,
                TokenTypeEnum.CONFIRMATION,
            );
            expect(token).toBeDefined();
            expect(isJWT(token)).toBe(true);
        });

        it("should verify a token", async () => {
            const decoded = await service.verifyToken<IEmailToken>(
                token,
                TokenTypeEnum.CONFIRMATION,
            );
            expect(decoded).toBeDefined();
            expect(decoded.id).toEqual(user.id);
            expect(decoded.version).toEqual(user.credentials.version);
            expect(decoded.sub).toEqual(user.email);
            expect(decoded.aud).toEqual(process.env.NESTSV_AUTH_DOMAIN);
            expect(decoded.iss).toEqual(process.env.NESTSV_AUTH_ID);
            expect(decoded.iat).toBeDefined();
            expect(decoded.exp).toBeDefined();
        });

        it("should throw an error if the token is invalid", async () => {
            const invalidToken = token + "invalid";
            await expect(
                service.verifyToken<IEmailToken>(
                    invalidToken,
                    TokenTypeEnum.CONFIRMATION,
                ),
            ).rejects.toThrow("Invalid token");
        });
    });

    it("should be defined", () => {
        expect(service).toBeDefined();
    });
});
