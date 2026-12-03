// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
    CallbackQuerySchema,
    FlowBodySchema,
    resolvedInputIssues,
    stepInputIssues,
} from "./index.js";

const SEND = "provider.google.reaction.gmail.send";
const TRIGGER = "provider.google.action.gmail.receive";
const send = (inputs: { name: string; value?: string }[]) => ({
    uuid: "b",
    type: "reaction" as const,
    name: SEND,
    inputs,
});
const complete = [
    { name: "from", value: "me" },
    { name: "to", value: "{{flow.step.a.from}}" },
    { name: "subject", value: "Hi" },
    { name: "body", value: "Hello" },
];

test("a flow body keeps the declared fields and drops the others", () => {
    const parsed = FlowBodySchema.parse({
        name: "My flow",
        userId: 1,
        _id: "x",
        lastRun: "2026-01-01",
        data: [{ uuid: "a", type: "action", name: TRIGGER, evil: true }],
    });
    assert.deepEqual(parsed, {
        name: "My flow",
        data: [{ uuid: "a", type: "action", name: TRIGGER, inputs: [] }],
    });
});

test("only declared steps of the right type are accepted", () => {
    for (const step of [
        { type: "reaction", name: "provider.github.reaction.repo.delete" },
        { type: "action", name: SEND },
        { type: "reaction", name: "auth.jwt.verify" },
    ]) {
        const result = FlowBodySchema.safeParse({ name: "x", data: [step] });
        assert.equal(result.success, false, step.name);
        assert.deepEqual(result.error.issues[0].path, ["data", 0, "name"]);
    }
});

test("a draft may miss required values, an enabled flow may not", () => {
    const draft = { name: "x", data: [send([{ name: "to", value: "" }])] };
    assert.equal(FlowBodySchema.safeParse(draft).success, true);

    const enabled = FlowBodySchema.safeParse({ ...draft, enabled: true });
    assert.equal(enabled.success, false);
    assert.deepEqual(
        enabled.error.issues.map((issue) => issue.message),
        [
            `${SEND}: the input from is required`,
            `${SEND}: the input to is required`,
            `${SEND}: the input subject is required`,
            `${SEND}: the input body is required`,
        ],
    );
    assert.equal(
        FlowBodySchema.safeParse({
            name: "x",
            enabled: true,
            data: [send(complete)],
        }).success,
        true,
    );
});

test("an input the step does not declare is always refused", () => {
    const result = FlowBodySchema.safeParse({
        name: "x",
        data: [send([{ name: "bcc", value: "spy@example.com" }])],
    });
    assert.equal(result.success, false);
    assert.equal(
        result.error.issues[0].message,
        `${SEND} has no input named bcc`,
    );
});

test("inputs are checked again once resolved, at run time", () => {
    assert.deepEqual(
        resolvedInputIssues(SEND, {
            from: "me",
            to: "a@b.c",
            subject: "",
            body: "x",
        }),
        [`${SEND}: the input subject is required`],
    );
    assert.deepEqual(
        resolvedInputIssues(SEND, {
            from: "me",
            to: "a@b.c",
            subject: "s",
            body: "x",
        }),
        [],
    );
    assert.deepEqual(
        stepInputIssues(
            { name: "provider.x.reaction.y" },
            { requireValues: false },
        ),
        ["provider.x.reaction.y is not declared by a provider"],
    );
});

test("the OAuth callback query is bounded", () => {
    assert.equal(
        CallbackQuerySchema.safeParse({ code: "c", state: "s" }).success,
        true,
    );
    assert.equal(CallbackQuerySchema.safeParse({ code: "c" }).success, false);
    assert.equal(
        CallbackQuerySchema.safeParse({ code: "x".repeat(2049), state: "s" })
            .success,
        false,
    );
});
