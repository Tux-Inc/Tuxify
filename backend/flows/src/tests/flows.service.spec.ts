// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Flows: storage, subscription to the provider actions, account deletion.
// The execution of the flows is tested in runs/tests/flow-runs.spec.ts.
import { Observable, of } from "rxjs";
import { FlowsService } from "../flows.service.js";

const SEND = "provider.google.reaction.gmail.send";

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
        model.find = () =>
            Object.assign(Promise.resolve(found), { lean: async () => found });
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
