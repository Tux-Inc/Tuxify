/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: app.e2e-spec.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: E2E tests for the app controller

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import {
    FastifyAdapter,
    NestFastifyApplication,
} from "@nestjs/platform-fastify";
import request from "supertest";
import { faker } from "@faker-js/faker";
import fastifyCookie from "@fastify/cookie";
import fastifyCors from "@fastify/cors";
import { corsOptions } from "../src/config/cors";
import { AppModule } from "../src/app.module";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "../src/jwt/jwt.service";
import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "../src/users/users.service";
import { HttpStatus, ValidationPipe } from "@nestjs/common";
import { MikroORM } from "@mikro-orm/core";
import { CommonService } from "../src/common/common.service";
import { IUser } from "../src/users/interfaces/user.interface";
import { TokenTypeEnum } from "../src/jwt/enums/token-type.enum";
import { OAuthProvidersEnum } from "../src/users/enums/oauth-providers.enum";

describe("AppController (e2e)", () => {
    // Emails go through the mailer service over NATS: record what would be sent.
    const mailerClient = { emit: jest.fn(), send: jest.fn() };
    const natsClient = { emit: jest.fn(), send: jest.fn() };
    const emitted = (pattern: string) =>
        mailerClient.emit.mock.calls.filter(([subject]) => subject === pattern)
            .length;
    let app: NestFastifyApplication,
        jwtService: JwtService,
        usersService: UsersService,
        commonService: CommonService;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider("MAILER_SERVICE")
            .useValue(mailerClient)
            .overrideProvider("NATS_CLIENT")
            .useValue(natsClient)
            .compile();

        app = moduleFixture.createNestApplication<NestFastifyApplication>(
            new FastifyAdapter(),
        );

        jwtService = app.get(JwtService);
        usersService = app.get(UsersService);
        commonService = app.get(CommonService);

        const configService = app.get(ConfigService);
        await app.register(fastifyCors, corsOptions("http://localhost:8080"));
        await app.register(fastifyCookie, {
            secret: configService.get<string>("COOKIE_SECRET"),
        });
        app.useGlobalPipes(
            new ValidationPipe({
                transform: true,
            }),
        );

        await app.init();
        await app.getHttpAdapter().getInstance().ready();
        // in-memory SQLite database (see setup-env.ts)
        await app.get(MikroORM).getSchemaGenerator().createSchema();
    });

    // Fixed seed: random data made the suite fail now and then (a first name
    // shorter than 3 characters or a password without a lowercase letter).
    faker.seed(2026);
    const name = faker.name.firstName();
    const email = faker.internet.email().toLowerCase();
    const password = faker.internet.password(10) + "A1!";
    const mockUser = {
        id: 1,
        name,
        email,
        credentials: {
            version: 0,
        },
    } as IUser;
    const newEmail = faker.internet.email().toLowerCase();

    describe("CORS", () => {
        it("lets the site send PATCH and DELETE (account update and deletion)", async () => {
            const res = await request(app.getHttpServer())
                .options("/api/users")
                .set("Origin", "http://localhost:8080")
                .set("Access-Control-Request-Method", "DELETE")
                .expect(204);
            expect(res.headers["access-control-allow-origin"]).toBe(
                "http://localhost:8080",
            );
            expect(res.headers["access-control-allow-methods"]).toContain(
                "DELETE",
            );
            expect(res.headers["access-control-allow-methods"]).toContain(
                "PATCH",
            );
        });
    });

    describe("health (Kubernetes probes)", () => {
        it("answers 200 with the database state, without authentication", async () => {
            const res = await request(app.getHttpServer())
                .get("/api/auth/health")
                .expect(200);
            expect(res.body).toEqual({
                status: "up",
                details: { database: "up" },
            });
        });
    });

    describe("api/auth", () => {
        const baseUrl = "/api/auth";

        describe("sign-up", () => {
            const signUpUrl = `${baseUrl}/sign-up`;

            it("should throw 400 error if email is missing", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if name is missing", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        email,
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if password1 is missing", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        email,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if password2 is missing", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        email,
                        password1: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if password1 and password2 do not match", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        email,
                        password1: password,
                        password2: faker.internet.password(10),
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if email is invalid", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        email: "test",
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if password is too short", async () => {
                const newPassword = faker.internet.password(5);
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        email,
                        password1: newPassword,
                        password2: newPassword,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if name has symbols", async () => {
                await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name: "test!",
                        email,
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should create a new user", async () => {
                const response = await request(app.getHttpServer())
                    .post(signUpUrl)
                    .send({
                        name,
                        email,
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.CREATED);
                expect(response.body).toMatchObject({
                    id: expect.any(String),
                    message: "Registration successful",
                });
            });
        });

        describe("confirm-email", () => {
            const confirmEmailUrl = `${baseUrl}/confirm-email`;

            it("should throw 400 error if token is missing", async () => {
                await request(app.getHttpServer())
                    .post(confirmEmailUrl)
                    .send({})
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if token is invalid", async () => {
                await request(app.getHttpServer())
                    .post(confirmEmailUrl)
                    .send({
                        confirmationToken: "test",
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should confirm the user", async () => {
                const confirmationToken = await jwtService.generateToken(
                    mockUser,
                    TokenTypeEnum.CONFIRMATION,
                );
                const response = await request(app.getHttpServer())
                    .post(confirmEmailUrl)
                    .send({
                        confirmationToken,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    user: expect.any(Object),
                    accessToken: expect.any(String),
                });
                mockUser.credentials.version = 1;
            });
        });

        describe("sign-in", () => {
            const signInUrl = `${baseUrl}/sign-in`;

            it("should throw 400 error if email or username is missing", async () => {
                await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if password is missing", async () => {
                await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: email,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if email is invalid", async () => {
                await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: "test@test",
                        password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 error if username is too long", async () => {
                await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: faker.internet.userName().repeat(100),
                        password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 401 error if user is not confirmed", async () => {
                const newName = faker.name.firstName();
                await usersService.create(
                    OAuthProvidersEnum.LOCAL,
                    newEmail,
                    newName,
                    password,
                );

                await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: newEmail,
                        password,
                    })
                    .expect(HttpStatus.UNAUTHORIZED);
            });

            it("should throw 401 error if password is incorrect", async () => {
                await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: email,
                        password: faker.internet.password(10),
                    })
                    .expect(HttpStatus.UNAUTHORIZED);
            });

            it("should sign in the user with email", async () => {
                const response = await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: email,
                        password,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    user: expect.any(Object),
                    accessToken: expect.any(String),
                });
                // tells the settings page what deleting the account requires
                expect(response.body.user.hasPassword).toBe(true);
            });

            it("should sign in the user with username", async () => {
                const user = await usersService.findOneById(mockUser.id);
                const response = await request(app.getHttpServer())
                    .post(signInUrl)
                    .send({
                        emailOrUsername: user.username,
                        password,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    user: expect.any(Object),
                    accessToken: expect.any(String),
                });
            });
        });

        describe("logout", () => {
            const logoutUrl = `${baseUrl}/logout`;

            it("should throw 401 if user is not signed in", async () => {
                await request(app.getHttpServer())
                    .post(logoutUrl)
                    .expect(HttpStatus.UNAUTHORIZED);
            });

            it("should logout the user", async () => {
                const signInRes = await request(app.getHttpServer())
                    .post(`${baseUrl}/sign-in`)
                    .send({
                        emailOrUsername: email,
                        password,
                    })
                    .expect(HttpStatus.OK);

                await request(app.getHttpServer())
                    .post(logoutUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .expect(HttpStatus.OK);
            });
        });

        describe("forgot-password", () => {
            const forgotPasswordUrl = `${baseUrl}/forgot-password`;

            it("should throw 400 if email is missing", async () => {
                await request(app.getHttpServer())
                    .post(forgotPasswordUrl)
                    .send({})
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 if email is invalid", async () => {
                await request(app.getHttpServer())
                    .post(forgotPasswordUrl)
                    .send({
                        email: "test@test",
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 200 even if user is not found", async () => {
                const response = await request(app.getHttpServer())
                    .post(forgotPasswordUrl)
                    .send({
                        email: faker.internet.email().toLowerCase(),
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(String),
                    message: "Reset password email sent",
                });
                expect(emitted("user.reset_password")).toBe(0);
            });

            it("should send forgot password email", async () => {
                const response = await request(app.getHttpServer())
                    .post(forgotPasswordUrl)
                    .send({
                        email,
                    })
                    .expect(HttpStatus.OK);
                expect(response.body).toMatchObject({
                    id: expect.any(String),
                    message: "Reset password email sent",
                });
                expect(emitted("user.reset_password")).toBe(1);
            });
        });

        const newPassword = faker.internet.password(10) + "A1!";
        describe("reset-password", () => {
            const resetPasswordUrl = `${baseUrl}/reset-password`;

            it("should throw 400 if token is missing", async () => {
                await request(app.getHttpServer())
                    .post(resetPasswordUrl)
                    .send({
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 if token is invalid", async () => {
                await request(app.getHttpServer())
                    .post(resetPasswordUrl)
                    .send({
                        resetToken: "invalid-token",
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should reset password", async () => {
                const resetToken = await jwtService.generateToken(
                    mockUser,
                    TokenTypeEnum.RESET_PASSWORD,
                );
                const response = await request(app.getHttpServer())
                    .post(resetPasswordUrl)
                    .send({
                        resetToken,
                        password1: newPassword,
                        password2: newPassword,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(String),
                    message: "Password reset successfully",
                });
            });
        });

        describe("update-password", () => {
            const updatePasswordUrl = `${baseUrl}/update-password`;

            it("should throw 401 if user is not signed in", async () => {
                await request(app.getHttpServer())
                    .patch(updatePasswordUrl)
                    .send({
                        password: newPassword,
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.UNAUTHORIZED);
            });

            it("should throw 400 if password is missing", async () => {
                const signInRes = await request(app.getHttpServer())
                    .post(`${baseUrl}/sign-in`)
                    .send({
                        emailOrUsername: email,
                        password: newPassword,
                    })
                    .expect(HttpStatus.OK);

                await request(app.getHttpServer())
                    .patch(updatePasswordUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 if password is invalid", async () => {
                const signInRes = await request(app.getHttpServer())
                    .post(`${baseUrl}/sign-in`)
                    .send({
                        emailOrUsername: email,
                        password: newPassword,
                    })
                    .expect(HttpStatus.OK);

                await request(app.getHttpServer())
                    .patch(updatePasswordUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        password: "invalid-password",
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should change password", async () => {
                const signInRes = await request(app.getHttpServer())
                    .post(`${baseUrl}/sign-in`)
                    .send({
                        emailOrUsername: email,
                        password: newPassword,
                    })
                    .expect(HttpStatus.OK);

                const response = await request(app.getHttpServer())
                    .patch(updatePasswordUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        password: newPassword,
                        password1: password,
                        password2: password,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    user: expect.any(Object),
                    accessToken: expect.any(String),
                });
            });
        });
    });

    describe("api/users", () => {
        const baseUrl = "/api/users";

        describe("find-user", () => {
            it("should throw 404 if id is not found", async () => {
                await request(app.getHttpServer())
                    .get(baseUrl + Math.floor(Math.random() * 1000))
                    .expect(HttpStatus.NOT_FOUND);
            });

            it("should throw 404 if username is not found", async () => {
                await request(app.getHttpServer())
                    .get(baseUrl + "/invalid-username")
                    .expect(HttpStatus.NOT_FOUND);
            });

            let username: string;
            it("should get user by id", async () => {
                const response = await request(app.getHttpServer())
                    .get(baseUrl + "/" + mockUser.id)
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(Number),
                    name: expect.any(String),
                    username: expect.any(String),
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                });

                username = response.body.username;
            });

            it("should get user by username", async () => {
                const response = await request(app.getHttpServer())
                    .get(baseUrl + "/" + username)
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(Number),
                    name: expect.any(String),
                    username: expect.any(String),
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                });
            });
        });

        const newEmail2 = faker.internet.email().toLowerCase();
        describe("email", () => {
            const emailUrl = `${baseUrl}/email`;
            let signInRes: request.Response;

            beforeAll(async () => {
                signInRes = await request(app.getHttpServer())
                    .post("/api/auth/sign-in")
                    .send({
                        emailOrUsername: email,
                        password: password,
                    })
                    .expect(HttpStatus.OK);
            });

            it("should throw 400 if email is missing", async () => {
                await request(app.getHttpServer())
                    .patch(emailUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        password: password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 if email is invalid", async () => {
                await request(app.getHttpServer())
                    .patch(emailUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        email: "invalid-email",
                        password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 400 if password is missing", async () => {
                await request(app.getHttpServer())
                    .patch(emailUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        email: faker.internet.email(),
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw 409 if email is already in use", async () => {
                await request(app.getHttpServer())
                    .patch(emailUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        email: newEmail,
                        password,
                    })
                    .expect(HttpStatus.CONFLICT);
            });

            it("should throw 400 if email is the same", async () => {
                await request(app.getHttpServer())
                    .patch(emailUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        email,
                        password,
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should change the email", async () => {
                const response = await request(app.getHttpServer())
                    .patch(emailUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        email: newEmail2,
                        password,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(Number),
                    name: expect.any(String),
                    email: newEmail2,
                    username: expect.any(String),
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                });
            });
        });

        describe("update", () => {
            let signInRes: request.Response;

            beforeAll(async () => {
                signInRes = await request(app.getHttpServer())
                    .post("/api/auth/sign-in")
                    .send({
                        emailOrUsername: newEmail2,
                        password: password,
                    })
                    .expect(HttpStatus.OK);
            });

            it("should throw 400 body is empty", async () => {
                await request(app.getHttpServer())
                    .patch(baseUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({})
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("update name", async () => {
                const newName = faker.name.firstName();
                const response = await request(app.getHttpServer())
                    .patch(baseUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        name: newName,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(Number),
                    name: commonService.formatName(newName),
                    username: expect.any(String),
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                });
            });

            it("update username", async () => {
                const newUsername = commonService.generatePointSlug(
                    faker.name.firstName(),
                );
                const response = await request(app.getHttpServer())
                    .patch(baseUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        username: newUsername,
                    })
                    .expect(HttpStatus.OK);

                expect(response.body).toMatchObject({
                    id: expect.any(Number),
                    name: expect.any(String),
                    username: newUsername,
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                });
            });
        });

        describe("delete", () => {
            let signInRes: request.Response;

            beforeAll(async () => {
                signInRes = await request(app.getHttpServer())
                    .post("/api/auth/sign-in")
                    .send({
                        emailOrUsername: newEmail2,
                        password: password,
                    })
                    .expect(HttpStatus.OK);
            });

            it("should throw a 401 if not authenticated", async () => {
                await request(app.getHttpServer())
                    .delete(baseUrl)
                    .expect(HttpStatus.UNAUTHORIZED);
            });

            it("should throw a 400 if password is missing", async () => {
                await request(app.getHttpServer())
                    .delete(baseUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({})
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should throw a 400 if password is wrong", async () => {
                await request(app.getHttpServer())
                    .delete(baseUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        password: faker.internet.password(),
                    })
                    .expect(HttpStatus.BAD_REQUEST);
            });

            it("should delete the user", async () => {
                await request(app.getHttpServer())
                    .delete(baseUrl)
                    .set(
                        "Authorization",
                        `Bearer ${signInRes.body.accessToken}`,
                    )
                    .set("Cookie", signInRes.header["set-cookie"])
                    .send({
                        password,
                    })
                    .expect(HttpStatus.NO_CONTENT);
                // flows and providers delete the data of the account
                expect(natsClient.emit).toHaveBeenCalledWith("user.deleted", {
                    userId: signInRes.body.user.id,
                });
            });
        });
    });

    afterAll(async () => {
        await app.close();
    });
});
