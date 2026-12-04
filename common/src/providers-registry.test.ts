// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
    PROVIDERS,
    PROVIDER_NAMES,
    WEBHOOK_SCOPES,
    isProviderName,
    isProviderStepName,
    isWebhookScope,
    providerManifest,
} from "./providers-registry.js";
import {
    defineProvider,
    toActionReactionService,
} from "./providers/define-provider.js";
import {
    ProvidersCatalog,
    announceProvider,
    publishProviderManifest,
} from "./providers/catalog.js";
import { GITHUB_PROVIDER } from "./providers/github.js";

test("known provider step names are accepted", () => {
    for (const name of [
        "provider.google.action.gmail.receive",
        "provider.github.reaction.issue.comment.reaction.create",
        "provider.microsoft.reaction.tasks.list.create",
        "provider.microsoft.action.outlook",
    ])
        assert.equal(isProviderStepName(name), true, name);
});

test("internal or malformed subjects are rejected", () => {
    for (const name of [
        "auth.jwt.verify",
        "providers.google.getTokens",
        "providers.*.getAllTokens",
        "flows.actions",
        "provider.google.action",
        "provider.unknown.action.x",
        "provider.google.action.>",
        "provider.google.action.*",
        "provider.google.action.gmail receive",
        "provider.google.action.gmail..receive",
        "",
        42,
    ])
        assert.equal(isProviderStepName(name), false, String(name));
});

test("the step type must match the subject", () => {
    assert.equal(
        isProviderStepName("provider.google.reaction.gmail.send", "reaction"),
        true,
    );
    assert.equal(
        isProviderStepName("provider.google.reaction.gmail.send", "action"),
        false,
    );
});

test("provider names and webhook scopes are whitelisted", () => {
    assert.equal(isProviderName("google"), true);
    assert.equal(isProviderName("google.add"), false);
    assert.equal(isWebhookScope("google", "gmail.receive"), true);
    assert.equal(isWebhookScope("microsoft", "outlook"), true);
    assert.equal(isWebhookScope("github", "issue.create"), false);
    assert.equal(isWebhookScope("microsoft", "outlook.>"), false);
});

test("only the steps a provider declares are accepted", () => {
    // well-formed, but declared by nobody: used to pass the old pattern check
    assert.equal(
        isProviderStepName("provider.github.reaction.repo.delete"),
        false,
    );
    assert.equal(
        isProviderStepName("provider.google.action.drive.share"),
        false,
    );
    for (const provider of PROVIDERS) {
        for (const step of [...provider.actions, ...provider.reactions]) {
            assert.equal(
                isProviderStepName(step.name, step.type),
                true,
                step.name,
            );
        }
    }
});

test("the registry is derived from the manifests", () => {
    assert.deepEqual([...PROVIDER_NAMES], ["google", "github", "microsoft"]);
    assert.deepEqual(WEBHOOK_SCOPES, {
        google: ["gmail.receive"],
        github: [],
        microsoft: ["outlook", "todo"],
    });
    assert.equal(providerManifest("github")?.title, "Github");
    assert.equal(providerManifest("evil"), undefined);
});

test("defineProvider rejects steps named after another provider or type, and duplicates", () => {
    const base = {
        name: "demo",
        title: "Demo",
        image: "",
        description: "",
        actions: [],
        reactions: [],
        webhooks: [],
    };
    const step = (name: string, type: "action" | "reaction") => ({
        name,
        type,
        title: name,
        description: "",
        inputs: [],
        outputs: [],
    });
    assert.throws(
        () =>
            defineProvider({
                ...base,
                actions: [step("provider.other.action.x", "action")],
            }),
        /not a valid action name/,
    );
    assert.throws(
        () =>
            defineProvider({
                ...base,
                reactions: [step("provider.demo.action.x", "reaction")],
            }),
        /not a valid reaction name/,
    );
    assert.throws(
        () =>
            defineProvider({
                ...base,
                reactions: [step("provider.demo.reaction.X>", "reaction")],
            }),
        /not a valid reaction name/,
    );
    assert.throws(
        () =>
            defineProvider({
                ...base,
                reactions: [
                    step("provider.demo.reaction.x", "reaction"),
                    step("provider.demo.reaction.x", "reaction"),
                ],
            }),
        /declared twice/,
    );
});

test("the catalog bucket: manifests published and watched", async () => {
    const stored = new Map<string, string>();
    const kv = {
        put: async (key: string, value: string) => void stored.set(key, value),
    };
    await publishProviderManifest(GITHUB_PROVIDER, async () => kv as any);
    assert.deepEqual(
        JSON.parse(stored.get("github")!),
        toActionReactionService(GITHUB_PROVIDER),
    );

    const catalog = new ProvidersCatalog(PROVIDER_NAMES);
    const put = (key: string, value: unknown) =>
        catalog.apply({
            key,
            operation: "PUT",
            string: () => JSON.stringify(value),
        });
    put("microsoft", { name: "microsoft" });
    put("google", { name: "google" });
    put("evil", { name: "evil" }); // not a declared provider: ignored
    assert.deepEqual(
        catalog.entries().map((p) => p.name),
        ["google", "microsoft"],
    );
    catalog.apply({ key: "google", operation: "DEL", string: () => "" });
    assert.deepEqual(
        catalog.entries().map((p) => p.name),
        ["microsoft"],
    );
});

test("a provider announces its manifest, retrying while NATS is not ready", async () => {
    let attempts = 0;
    const logs: string[] = [];
    await announceProvider(
        GITHUB_PROVIDER,
        {
            log: (m: string) => logs.push(m),
            warn: (m: string) => logs.push(m),
        },
        async () => {
            attempts++;
            if (attempts < 3) throw new Error("no JetStream");
            return { put: async () => 1 } as any;
        },
        1,
    );
    assert.equal(attempts, 3);
    assert.match(logs[logs.length - 1], /Catalog of github published/);
});
