// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/**
 * Providers known by the platform, and the NATS subjects they may receive from
 * user-controlled input (flow steps, webhook routes). Everything else is rejected:
 * a flow step name or a URL parameter must never be able to reach an internal
 * subject such as `auth.jwt.verify` or `providers.*.getTokens`.
 */
import { GITHUB_PROVIDER } from "./providers/github.js";
import { GOOGLE_PROVIDER } from "./providers/google.js";
import { MICROSOFT_PROVIDER } from "./providers/microsoft.js";
import type { ProviderManifest } from "./providers/define-provider.js";
import type { ActionReaction } from "./action-reaction.js";

/** Manifests of every provider (see providers/): the single source of truth. */
export const PROVIDERS = [
    GOOGLE_PROVIDER,
    GITHUB_PROVIDER,
    MICROSOFT_PROVIDER,
] as const;

export type ProviderName = (typeof PROVIDERS)[number]["name"];

export const PROVIDER_NAMES: readonly ProviderName[] = PROVIDERS.map(
    (provider) => provider.name,
);

export function isProviderName(value: unknown): value is ProviderName {
    return (
        typeof value === "string" &&
        (PROVIDER_NAMES as readonly string[]).includes(value)
    );
}

/** Manifest of a provider, or undefined for an unknown name. */
export function providerManifest(name: unknown): ProviderManifest | undefined {
    return PROVIDERS.find((provider) => provider.name === name);
}

/** Every declared step, by NATS subject. */
const DECLARED_STEPS = new Map<string, ActionReaction>(
    PROVIDERS.flatMap((provider) =>
        [...provider.actions, ...provider.reactions].map(
            (step) => [step.name, step] as const,
        ),
    ),
);

/** Declaration of an action or a reaction (inputs, outputs), if any. */
export function declaredStep(name: unknown): ActionReaction | undefined {
    return typeof name === "string" ? DECLARED_STEPS.get(name) : undefined;
}

/**
 * True when `name` is an action or a reaction declared by a provider
 * (optionally of the given type). Only these subjects may come from a user.
 */
export function isProviderStepName(
    name: unknown,
    type?: "action" | "reaction",
): name is string {
    if (typeof name !== "string") return false;
    const declared = DECLARED_STEPS.get(name);
    return (
        declared !== undefined && (type === undefined || declared.type === type)
    );
}

/** Webhook scopes accepted on `POST /providers/:provider/action/:scope`. */
export const WEBHOOK_SCOPES = Object.fromEntries(
    PROVIDERS.map((provider) => [provider.name, provider.webhooks]),
) as Readonly<Record<ProviderName, readonly string[]>>;

export function isWebhookScope(provider: unknown, scope: unknown): boolean {
    return (
        isProviderName(provider) &&
        typeof scope === "string" &&
        WEBHOOK_SCOPES[provider].includes(scope)
    );
}
