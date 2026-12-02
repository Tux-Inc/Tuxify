// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { of } from "rxjs";
import { signUserState } from "@tuxify/common";
import { ActionsService } from "./actions.service.js";

describe("ActionsService webhooks (signed clientState)", () => {
    const secret = "webhook-secret";
    let published: { trigger: any; dedupId?: string }[];
    let service: ActionsService;
    const getEmail = vi.fn(() => of({ subject: "Hello" }));
    const getTask = vi.fn(() => of({ title: "Task" }));

    beforeEach(() => {
        process.env.MICROSOFT_WEBHOOK_SECRET = secret;
        published = [];
        getEmail.mockClear();
        getTask.mockClear();
        const nats = {
            publishTrigger: async (trigger: any, dedupId?: string) => {
                published.push({ trigger, dedupId });
            },
        };
        service = new ActionsService(
            nats as any,
            { getEmail, getTask } as any,
            {} as any,
            {} as any,
        );
    });

    const outlook = (clientState: string) => ({
        value: [{ clientState, resourceData: { id: "msg-1" } }],
    });

    it("triggers the flows of the user carried by a valid clientState", async () => {
        await service.receiveEmail(outlook(signUserState(7, secret)) as any);
        expect(getEmail).toHaveBeenCalledWith({
            userId: 7,
            input: { messageId: "msg-1" },
        });
        expect(published).toEqual([
            {
                trigger: {
                    userId: 7,
                    actionName: "provider.microsoft.action.outlook",
                    data: { subject: "Hello" },
                },
                dedupId: "outlook.7.msg-1",
            },
        ]);
    });

    it("ignores forged clientStates, including the old <random>.<userId> format", async () => {
        for (const state of [
            "deadbeef.7",
            signUserState(7, "other-secret"),
            "",
            "7",
        ]) {
            await service.receiveEmail(outlook(state) as any);
        }
        expect(getEmail).not.toHaveBeenCalled();
        expect(published).toHaveLength(0);
    });

    it("rejects every notification when no secret is configured", async () => {
        const state = signUserState(7, secret);
        delete process.env.MICROSOFT_WEBHOOK_SECRET;
        await service.receiveEmail(outlook(state) as any);
        expect(published).toHaveLength(0);
    });

    it("handles To Do notifications sent as { value: [...] }", async () => {
        await service.receiveTodo({
            value: [
                // Graph always sends the resource path of the task
                {
                    clientState: "forged.3",
                    resource: "Users/u/todo/lists/l0/tasks/t0",
                    resourceData: { id: "t0" },
                },
                {
                    clientState: signUserState(3, secret),
                    resource: "Users/u/todo/lists/l1/tasks/t1",
                    resourceData: { id: "t1" },
                },
            ],
        } as any);
        expect(getTask).toHaveBeenCalledTimes(1);
        expect(published.map((e) => e.trigger.userId)).toEqual([3]);
    });

    it("ignores malformed payloads", async () => {
        await service.receiveEmail({} as any);
        await service.receiveTodo(undefined as any);
        expect(published).toHaveLength(0);
    });
});
