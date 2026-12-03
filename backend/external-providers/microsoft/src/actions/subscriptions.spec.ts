// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// B2 (renewal of Graph subscriptions) and B5 (To Do list id).
import { of, throwError } from "rxjs";
import { signUserState } from "@tuxify/common";
import { ActionsService, parseTodoResource } from "./actions.service.js";

describe("Microsoft subscriptions", () => {
    beforeEach(() => {
        process.env.API_BASE_URL = "https://tuxify.tux-inc.com/api";
        process.env.MICROSOFT_WEBHOOK_SECRET = "secret";
    });

    it("B5: reads the list and the task from the notification resource", () => {
        expect(
            parseTodoResource("Users/abc/todo/lists/LIST%3D1/tasks/TASK2"),
        ).toEqual({ listId: "LIST=1", taskId: "TASK2" });
        expect(parseTodoResource("Users/abc/messages/1")).toBeNull();
        expect(parseTodoResource(undefined)).toBeNull();
    });

    it("B5: asks for the task in its own list", async () => {
        const getTask = vi.fn(() => of({ title: "Task" }));
        const service = new ActionsService(
            { publishTrigger: async () => undefined } as any,
            { getTask } as any,
            {} as any,
            {} as any,
        );
        await service.receiveTodo({
            value: [
                {
                    clientState: signUserState(7, "secret"),
                    resource: "Users/abc/todo/lists/list-1/tasks/task-9",
                    resourceData: { id: "task-9" },
                } as any,
            ],
        });
        expect(getTask).toHaveBeenCalledWith({
            userId: 7,
            input: { listId: "list-1", taskId: "task-9" },
        });
    });

    describe("B2: renewal", () => {
        const subscriptions = (userId: number) => ({
            value: [
                {
                    id: `s${userId}-mail`,
                    notificationUrl:
                        "https://tuxify.tux-inc.com/api/providers/microsoft/action/outlook",
                },
                {
                    id: `s${userId}-other`,
                    notificationUrl: "https://other-app.example/hook",
                },
            ],
        });
        let patches: { url: string; body: any; token: string }[];
        const build = (links: any[], failingUser?: number) => {
            patches = [];
            const http = {
                get: (_url: string, config: any) => {
                    const userId = Number(
                        config.headers.Authorization.split("-")[1],
                    );
                    return userId === failingUser
                        ? throwError(() => new Error("401"))
                        : of({ data: subscriptions(userId) });
                },
                patch: (url: string, body: any, config: any) => (
                    patches.push({
                        url,
                        body,
                        token: config.headers.Authorization,
                    }),
                    of({ data: {} })
                ),
            };
            return new ActionsService(
                {} as any,
                {} as any,
                http as any,
                { getAllTokens: async () => links } as any,
            );
        };

        it("extends only the Tuxify subscriptions of every linked user", async () => {
            const renewed = await build([
                { userId: 1, accessToken: "token-1" },
                { userId: 2, accessToken: "token-2" },
            ]).renewSubscriptions();
            expect(renewed).toBe(2);
            expect(patches.map((p) => p.url)).toEqual([
                "https://graph.microsoft.com/v1.0/subscriptions/s1-mail",
                "https://graph.microsoft.com/v1.0/subscriptions/s2-mail",
            ]);
            const expiresIn =
                new Date(patches[0].body.expirationDateTime).getTime() -
                Date.now();
            expect(expiresIn).toBeGreaterThan(47 * 3600 * 1000);
            expect(expiresIn).toBeLessThanOrEqual(48 * 3600 * 1000);
        });

        it("keeps going when one user fails", async () => {
            const renewed = await build(
                [
                    { userId: 1, accessToken: "token-1" },
                    { userId: 2, accessToken: "token-2" },
                ],
                1,
            ).renewSubscriptions();
            expect(renewed).toBe(1);
            expect(patches[0].token).toBe("Bearer token-2");
        });
    });
});
