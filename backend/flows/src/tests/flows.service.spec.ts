// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Flow engine: execution of the steps, references between steps, lastRun.
import { Observable, of, throwError } from "rxjs";
import { FlowsService } from "../flows.service.js";

const TRIGGER = "provider.google.action.gmail.receive";
const SEND = "provider.google.reaction.gmail.send";
const ISSUE = "provider.github.reaction.issue.create";

const step = (
    uuid: string,
    type: "action" | "reaction",
    name: string,
    inputs: { name: string; value?: unknown }[] = [],
) => ({
    uuid,
    type,
    name,
    inputs,
});

const flow = (data: unknown[], extra: Record<string, unknown> = {}) => ({
    _id: "0b7f5c2e-4f6e-4c8a-9a39-2f1d7f1d2a10",
    userId: 42,
    name: "My flow",
    enabled: true,
    data,
    ...extra,
});

describe("FlowsService", () => {
    let sent: { pattern: string; data: any }[];
    let emitted: { pattern: string; data: any }[];
    let replies: Record<string, (data: any) => Observable<unknown>>;
    let updates: { filter: any; update: any }[];
    let found: any[];
    let lastFind: any;
    let service: FlowsService;
    let deletedFilters: any[] = [];

    beforeEach(() => {
        sent = [];
        emitted = [];
        deletedFilters = [];
        updates = [];
        found = [];
        replies = {};
        const model: any = function (doc: any) {
            return { ...doc, save: async () => doc };
        };
        // works with await find() and with find().lean()
        model.find = (filter: any) => (
            (lastFind = filter),
            Object.assign(Promise.resolve(found), { lean: async () => found })
        );
        model.deleteMany = async (filter: any) => (
            deletedFilters.push(filter),
            { deletedCount: 2 }
        );
        model.updateOne = async (filter: any, update: any) =>
            updates.push({ filter, update });
        model.findOneAndUpdate = async (
            filter: any,
            update: any,
            options: any,
        ) => ({ filter, update, options });
        const nats = {
            send: (pattern: string, data: any) => {
                sent.push({ pattern, data });
                return (replies[pattern] ?? (() => of({})))(data);
            },
            emit: (pattern: string, data: any) => (
                emitted.push({ pattern, data }),
                of(undefined)
            ),
        };
        service = new FlowsService(model, nats as any);
    });

    const trigger = (
        data: unknown = { subject: "Invoice", from: "bank@example.com" },
    ) => service.handleActions({ userId: 42, actionName: TRIGGER, data });

    it("looks for the enabled flows of the user that start with this action", async () => {
        await trigger();
        expect(lastFind).toEqual({
            userId: 42,
            enabled: true,
            data: { $elemMatch: { name: TRIGGER } },
        });
    });

    it("runs the reactions in order with the outputs of the previous steps", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", ISSUE, [
                    { name: "title", value: "{{ flow.step.a.subject }}" },
                    { name: "repo", value: "tux-inc/tuxify" },
                ]),
                step("c", "reaction", SEND, [
                    { name: "to", value: "{{flow.step.a.from}}" }, // no spaces
                    { name: "body", value: "{{ flow.step.b.url }}" },
                ]),
            ]),
        ];
        replies[ISSUE] = () =>
            of({ url: "https://github.com/tux-inc/tuxify/issues/1" });
        await trigger();
        expect(sent).toEqual([
            {
                pattern: ISSUE,
                data: {
                    userId: 42,
                    input: { title: "Invoice", repo: "tux-inc/tuxify" },
                },
            },
            {
                pattern: SEND,
                data: {
                    userId: 42,
                    input: {
                        to: "bank@example.com",
                        body: "https://github.com/tux-inc/tuxify/issues/1",
                    },
                },
            },
        ]);
    });

    it("records lastRun after a successful run, without re-subscribing to the actions", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", SEND)]),
        ];
        await trigger();
        expect(updates).toHaveLength(1);
        expect(updates[0].filter).toEqual({ _id: found[0]._id, userId: 42 });
        expect(updates[0].update.$set.lastRun).toBeInstanceOf(Date);
        expect(emitted).toHaveLength(0);
    });

    it("stops at the first failing step and does not record a run", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", ISSUE),
                step("c", "reaction", SEND),
            ]),
        ];
        replies[ISSUE] = () => throwError(() => new Error("GitHub is down"));
        await trigger();
        expect(sent.map((m) => m.pattern)).toEqual([ISSUE]);
        expect(updates).toHaveLength(0);
    });

    it("fails a step whose input refers to a missing output", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", SEND, [
                    { name: "to", value: "{{ flow.step.a.missing }}" },
                ]),
            ]),
        ];
        await trigger();
        expect(sent).toHaveLength(0);
        expect(updates).toHaveLength(0);
    });

    it("keeps text that only looks like a reference", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", SEND, [
                    { name: "body", value: "Hello {{ name }}" },
                ]),
            ]),
        ];
        await trigger();
        expect(sent[0].data.input).toEqual({ body: "Hello {{ name }}" });
    });

    it("ignores the other triggers of the flow", async () => {
        found = [
            flow([
                step("x", "action", "provider.microsoft.action.outlook"),
                step("a", "action", TRIGGER),
                step("b", "reaction", SEND, [
                    { name: "subject", value: "{{ flow.step.a.subject }}" },
                ]),
            ]),
        ];
        await trigger();
        expect(sent).toEqual([
            {
                pattern: SEND,
                data: { userId: 42, input: { subject: "Invoice" } },
            },
        ]);
    });

    it("never sends a step to a subject that is not a provider reaction", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", "providers.google.getTokens"),
            ]),
        ];
        await trigger();
        expect(sent).toHaveLength(0);
        expect(updates).toHaveLength(0);
    });

    it("runs every matching flow even if one of them fails", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", ISSUE)], {
                _id: "f1",
            }),
            flow([step("a", "action", TRIGGER), step("b", "reaction", SEND)], {
                _id: "f2",
            }),
        ];
        replies[ISSUE] = () => throwError(() => new Error("down"));
        await trigger();
        expect(sent.map((m) => m.pattern)).toEqual([ISSUE, SEND]);
        expect(updates.map((u) => u.filter._id)).toEqual(["f2"]);
    });

    it("subscribes to the provider actions of a new flow", async () => {
        await service.createFlow(
            flow([
                step("a", "action", "provider.microsoft.action.todo", [
                    { name: "todoTaskListId", value: "list-1" },
                ]),
                step("x", "action", "auth.jwt.verify"),
                step("b", "reaction", SEND),
            ]) as any,
        );
        expect(emitted).toEqual([
            {
                pattern: "provider.microsoft.subscribe.todo",
                data: { userId: 42, input: { todoTaskListId: "list-1" } },
            },
        ]);
    });

    it("returns the updated flow and refreshes updatedAt", async () => {
        const result: any = await service.updateFlow(
            flow([], { name: "Renamed" }) as any,
        );
        expect(result.options).toEqual({ new: true });
        expect(result.filter).toEqual({
            _id: "0b7f5c2e-4f6e-4c8a-9a39-2f1d7f1d2a10",
            userId: 42,
        });
        expect(result.update.updatedAt).toBeInstanceOf(Date);
    });

    it("deletes every flow of a deleted account", async () => {
        await expect(service.deleteUserFlows(42)).resolves.toBe(2);
        expect(deletedFilters).toEqual([{ userId: 42 }]);
    });
});
