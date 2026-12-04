// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

// The HTTP routes of auth are rate limited (sign-in, sign-up, password reset,
// OAuth...): the guard was written but never applied. NATS messages from the
// other services go through the same controllers and must not be limited.
import fastifyCookie from "@fastify/cookie";
import { ExecutionContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import {
    FastifyAdapter,
    NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "../auth.controller.js";
import { AuthService } from "../auth.service.js";
import { UsersService } from "../../users/users.service.js";
import { FastifyThrottlerGuard } from "../guards/fastify-throttler.guard.js";

describe("Rate limit of the auth routes", () => {
    let app: NestFastifyApplication;
    const authService = {
        signIn: vi.fn(async () => {
            throw new Error("not reached in this test");
        }),
    };

    beforeAll(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [
                ThrottlerModule.forRoot({
                    throttlers: [{ ttl: 60_000, limit: 2 }],
                }),
            ],
            controllers: [AuthController],
            providers: [
                { provide: AuthService, useValue: authService },
                { provide: UsersService, useValue: {} },
                { provide: ConfigService, useValue: { get: () => undefined } },
            ],
        }).compile();
        app = moduleRef.createNestApplication<NestFastifyApplication>(
            new FastifyAdapter(),
        );
        await app.register(fastifyCookie as any, { secret: "test-secret" });
        await app.init();
        await app.getHttpAdapter().getInstance().ready();
    });

    afterAll(async () => {
        await app.close();
    });

    it("answers 429 once the limit is reached", async () => {
        const signIn = () =>
            app.inject({
                method: "POST",
                url: "/api/auth/sign-in",
                payload: { emailOrUsername: "jane", password: "x" },
            });

        const statuses = [];
        for (let i = 0; i < 3; i++) {
            statuses.push((await signIn()).statusCode);
        }

        expect(statuses.slice(0, 2)).not.toContain(429);
        expect(statuses[2]).toBe(429);
        expect(authService.signIn).toHaveBeenCalledTimes(2);
    });

    it("does not limit the NATS messages", async () => {
        const guard = app.get(FastifyThrottlerGuard, { strict: false });
        const context = { getType: () => "rpc" } as unknown as ExecutionContext;

        await expect(guard.canActivate(context)).resolves.toBe(true);
    });
});
