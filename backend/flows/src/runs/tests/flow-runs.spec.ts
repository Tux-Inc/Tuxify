// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Durable flow engine: triggers and steps as JetStream messages, with a fake
// JetStream (publication with deduplication, ack / nak / term recorded).
import { Observable, of, throwError } from "rxjs";
import {
    FLOW_DEAD_SUBJECT,
    FLOW_STEP_SUBJECT,
    REQUEST_ID_HEADER,
    currentRequestId,
    declaredStep,
} from "@tuxify/common";
import { FlowsService } from "../../flows.service.js";
import { FlowRunner } from "../flow-runner.service.js";
import { FlowRunsService } from "../flow-runs.service.js";
import { MAX_DELIVERIES } from "../flow-run.js";

const TRIGGER = "provider.google.action.gmail.receive";
const SEND = "provider.google.reaction.gmail.send";
const ISSUE = "provider.github.reaction.issue.create";

/**
 * A flow step; a reaction gets every input its manifest declares (default
 * values), overridden or extended by `inputs`.
 */
const step = (
    uuid: string,
    type: "action" | "reaction",
    name: string,
    inputs: { name: string; value?: unknown }[] = [],
) => {
    const declared =
        type === "reaction" ? (declaredStep(name)?.inputs ?? []) : [];
    const given = new Map(inputs.map((input) => [input.name, input]));
    return {
        uuid,
        type,
        name,
        inputs: [
            ...declared.map(
                (input) =>
                    given.get(input.name) ?? {
                        name: input.name,
                        value: `${input.name}-value`,
                    },
            ),
            ...inputs.filter(
                (input) => !declared.some((d) => d.name === input.name),
            ),
        ],
    };
};

const flow = (data: unknown[], extra: Record<string, unknown> = {}) => ({
    _id: "0b7f5c2e-4f6e-4c8a-9a39-2f1d7f1d2a10",
    userId: 42,
    name: "My flow",
    enabled: true,
    data,
    ...extra,
});

type Outcome = "ack" | `nak:${number}` | `term:${string}` | "pending";

/** A delivered JetStream message that records how it was settled. */
class FakeMsg {
    outcome: Outcome = "pending";
    headers?: { get: (name: string) => string };

    constructor(
        private readonly payload: unknown,
        readonly info: { deliveryCount: number; streamSequence: number },
        requestId?: string,
    ) {
        if (requestId) {
            this.headers = {
                get: (name) => (name === REQUEST_ID_HEADER ? requestId : ""),
            };
        }
    }

    json<T>(): T {
        return JSON.parse(JSON.stringify(this.payload)) as T;
    }
    string(): string {
        return JSON.stringify(this.payload);
    }
    ack() {
        this.outcome = "ack";
    }
    nak(delay?: number) {
        this.outcome = `nak:${delay}`;
    }
    term(reason?: string) {
        this.outcome = `term:${reason}`;
    }
}

describe("Durable flow runs (JetStream)", () => {
    let sent: { pattern: string; data: any }[];
    let replies: Record<string, (data: any) => Observable<unknown>>;
    let updates: { filter: any; update: any }[];
    let found: any[];
    let lastFind: any;
    let published: {
        subject: string;
        data: any;
        msgID?: string;
        requestId?: string;
    }[];
    let seenIds: Set<string>;
    let runs: FlowRunsService;
    let sequence: number;

    beforeEach(() => {
        sent = [];
        replies = {};
        updates = [];
        found = [];
        published = [];
        seenIds = new Set();
        sequence = 0;
        const model: any = {
            find: (filter: any) => (
                (lastFind = filter),
                Object.assign(Promise.resolve(found), {
                    lean: async () => found,
                })
            ),
            updateOne: async (filter: any, update: any) =>
                updates.push({ filter, update }),
        };
        const nats = {
            send: (pattern: string, data: any) => {
                sent.push({ pattern, data });
                return (replies[pattern] ?? (() => of({})))(data);
            },
            emit: () => of(undefined),
        };
        runs = new FlowRunsService(
            new FlowsService(model, nats as any),
            new FlowRunner(model, nats as any),
        );
        // the JetStream client: stores each publication, deduplicated by id
        (runs as any).js = {
            publish: async (subject: string, data: string, options: any) => {
                if (options?.msgID) {
                    if (seenIds.has(options.msgID)) return;
                    seenIds.add(options.msgID);
                }
                published.push({
                    subject,
                    data: JSON.parse(data),
                    msgID: options?.msgID,
                    requestId: options?.headers?.get(REQUEST_ID_HEADER),
                });
            },
        };
    });

    const deliver = (payload: unknown, deliveryCount = 1, requestId?: string) =>
        new FakeMsg(
            payload,
            { deliveryCount, streamSequence: ++sequence },
            requestId,
        );

    /** Delivers a trigger, then every step message it leads to. */
    async function trigger(
        data: unknown = { subject: "Invoice", from: "bank@example.com" },
    ): Promise<FakeMsg[]> {
        const msg = deliver({ userId: 42, actionName: TRIGGER, data });
        await runs.handleTrigger(msg as any);
        const delivered = [msg];
        for (let i = 0; i < published.length; i++) {
            if (published[i].subject !== FLOW_STEP_SUBJECT) continue;
            const stepMsg = deliver(published[i].data);
            await runs.handleStep(stepMsg as any);
            delivered.push(stepMsg);
        }
        return delivered;
    }

    const steps = () =>
        published.filter((p) => p.subject === FLOW_STEP_SUBJECT);
    const deadLetters = () =>
        published.filter((p) => p.subject === FLOW_DEAD_SUBJECT);

    it("looks for the enabled flows of the user that start with this action", async () => {
        const [triggerMsg] = await trigger();
        expect(lastFind).toEqual({
            userId: 42,
            enabled: true,
            data: { $elemMatch: { name: TRIGGER } },
        });
        expect(triggerMsg.outcome).toBe("ack");
    });

    it("runs the reactions in order with the outputs of the previous steps", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", ISSUE, [
                    { name: "title", value: "{{ flow.step.a.subject }}" },
                    { name: "repository", value: "tux-inc/tuxify" },
                ]),
                step("c", "reaction", SEND, [
                    { name: "to", value: "{{flow.step.a.from}}" }, // no spaces
                    { name: "body", value: "{{ flow.step.b.url }}" },
                ]),
            ]),
        ];
        replies[ISSUE] = () =>
            of({ url: "https://github.com/tux-inc/tuxify/issues/1" });
        const delivered = await trigger();
        expect(sent.map((m) => m.pattern)).toEqual([ISSUE, SEND]);
        expect(sent[0].data).toMatchObject({
            userId: 42,
            input: { title: "Invoice", repository: "tux-inc/tuxify" },
        });
        expect(sent[1].data).toMatchObject({
            userId: 42,
            input: {
                to: "bank@example.com",
                body: "https://github.com/tux-inc/tuxify/issues/1",
            },
        });
        // one message per step, each acknowledged on its own
        expect(steps().map((s) => s.data.index)).toEqual([1, 2]);
        expect(delivered.map((m) => m.outcome)).toEqual(["ack", "ack", "ack"]);
    });

    it("records lastRun once the last step is done", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", SEND)]),
        ];
        await trigger();
        expect(updates).toHaveLength(1);
        expect(updates[0].filter).toEqual({ _id: found[0]._id, userId: 42 });
        expect(updates[0].update.$set.lastRun).toBeInstanceOf(Date);
    });

    it("retries a failing step later, from that step only", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", ISSUE),
                step("c", "reaction", SEND),
            ]),
        ];
        replies[SEND] = () => throwError(() => new Error("Gmail is down"));
        const delivered = await trigger();
        expect(sent.map((m) => m.pattern)).toEqual([ISSUE, SEND]);
        expect(delivered.at(-1).outcome).toBe("nak:5000");
        expect(updates).toHaveLength(0);

        // second delivery of the same message, Gmail is back
        delete replies[SEND];
        const failed = steps().at(-1).data;
        const again = deliver(failed, 2);
        await runs.handleStep(again as any);
        expect(sent.map((m) => m.pattern)).toEqual([ISSUE, SEND, SEND]);
        expect(again.outcome).toBe("ack");
        expect(updates).toHaveLength(1);
    });

    it("waits longer at each attempt, then moves the step to the dead letters", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", ISSUE)]),
        ];
        replies[ISSUE] = () => throwError(() => new Error("GitHub is down"));
        await trigger();
        const stepMessage = steps()[0].data;
        const outcomes: Outcome[] = [];
        for (let attempt = 1; attempt <= MAX_DELIVERIES; attempt++) {
            const msg = deliver(stepMessage, attempt);
            await runs.handleStep(msg as any);
            outcomes.push(msg.outcome);
        }
        expect(outcomes).toEqual([
            "nak:5000",
            "nak:30000",
            "nak:120000",
            "nak:600000",
            "term:GitHub is down",
        ]);
        expect(deadLetters()).toHaveLength(1);
        expect(deadLetters()[0].data).toMatchObject({
            kind: "step",
            reason: "GitHub is down",
            deliveries: MAX_DELIVERIES,
            message: { flowId: found[0]._id, index: 1 },
        });
    });

    it("logs the message of the error object a provider replies with", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", ISSUE)]),
        ];
        // what a provider's RpcException becomes on the caller's side
        replies[ISSUE] = () =>
            throwError(() => ({
                status: "error",
                message: "No GitHub account linked",
            }));
        await trigger();
        const last = deliver(steps()[0].data, MAX_DELIVERIES);
        await runs.handleStep(last as any);
        expect(last.outcome).toBe("term:No GitHub account linked");
        expect(deadLetters()[0].data.reason).toBe("No GitHub account linked");
    });

    it("gives up at once on a step whose input refers to a missing output", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", SEND, [
                    { name: "to", value: "{{ flow.step.a.missing }}" },
                ]),
            ]),
        ];
        const delivered = await trigger();
        expect(sent).toHaveLength(0);
        expect(updates).toHaveLength(0);
        expect(delivered.at(-1).outcome).toMatch(
            /^term:Missing required input/,
        );
        expect(deadLetters()).toHaveLength(1);
    });

    it("gives up at once when a required input resolves to nothing, or is not declared", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", SEND, [
                    { name: "subject", value: "{{ flow.step.a.subject }}" },
                ]),
            ]),
            flow(
                [
                    step("a", "action", TRIGGER),
                    step("b", "reaction", SEND, [
                        { name: "bcc", value: "spy" },
                    ]),
                ],
                { _id: "f2" },
            ),
        ];
        const delivered = await trigger({ subject: "", from: "x" });
        expect(sent).toHaveLength(0);
        expect(delivered.slice(1).map((m) => m.outcome)).toEqual([
            `term:${SEND}: the input subject is required`,
            `term:${SEND} has no input named bcc`,
        ]);
        expect(deadLetters()).toHaveLength(2);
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
        expect(sent[0].data.input).toMatchObject({ body: "Hello {{ name }}" });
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
        expect(sent.map((m) => m.pattern)).toEqual([SEND]);
        expect(sent[0].data.input).toMatchObject({ subject: "Invoice" });
    });

    it("never sends a step to a subject that is not a provider reaction", async () => {
        found = [
            flow([
                step("a", "action", TRIGGER),
                step("b", "reaction", "providers.google.getTokens"),
            ]),
        ];
        const delivered = await trigger();
        expect(sent).toHaveLength(0);
        expect(updates).toHaveLength(0);
        expect(delivered.at(-1).outcome).toBe(
            "term:providers.google.getTokens is not a provider reaction",
        );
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

    it("starts the runs once when the same trigger is delivered again", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", SEND)]),
        ];
        const payload = { userId: 42, actionName: TRIGGER, data: {} };
        const first = new FakeMsg(payload, {
            deliveryCount: 1,
            streamSequence: 7,
        });
        const again = new FakeMsg(payload, {
            deliveryCount: 2,
            streamSequence: 7,
        });
        await runs.handleTrigger(first as any);
        await runs.handleTrigger(again as any);
        expect(steps()).toHaveLength(1);
        expect(steps()[0].msgID).toBe(`t7.${found[0]._id}.1`);
        expect(again.outcome).toBe("ack");
    });

    it("runs the steps the flow had when it was triggered", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", SEND)]),
        ];
        const triggerMsg = deliver({
            userId: 42,
            actionName: TRIGGER,
            data: {},
        });
        await runs.handleTrigger(triggerMsg as any);
        // the flow is edited before its step runs
        found[0].data[1].name = ISSUE;
        await runs.handleStep(deliver(steps()[0].data) as any);
        expect(sent.map((m) => m.pattern)).toEqual([SEND]);
    });

    it("retries a trigger when the flows cannot be read, and drops a malformed one", async () => {
        const failing = new FakeMsg(
            { userId: 42, actionName: TRIGGER, data: {} },
            { deliveryCount: 1, streamSequence: 1 },
        );
        (runs as any).flowsService.findFlowsForUserAction = async () => {
            throw new Error("MongoDB is down");
        };
        await runs.handleTrigger(failing as any);
        expect(failing.outcome).toBe("nak:5000");

        const malformed = deliver({ actionName: TRIGGER });
        await runs.handleTrigger(malformed as any);
        expect(malformed.outcome).toBe("term:Malformed trigger");
        expect(deadLetters()[0].data.kind).toBe("trigger");
    });

    it("keeps the request id of the trigger along the run", async () => {
        found = [
            flow([step("a", "action", TRIGGER), step("b", "reaction", SEND)]),
        ];
        let seen: string | undefined;
        replies[SEND] = () => ((seen = currentRequestId()), of({}));
        const { runWithRequestId } = await import("@tuxify/common");
        const msg = deliver(
            { userId: 42, actionName: TRIGGER, data: {} },
            1,
            "req-42",
        );
        await runWithRequestId("req-42", () => runs.handleTrigger(msg as any));
        expect(steps()[0].requestId).toBe("req-42");
        await runWithRequestId("req-42", () =>
            runs.handleStep(deliver(steps()[0].data) as any),
        );
        expect(seen).toBe("req-42");
    });
});
