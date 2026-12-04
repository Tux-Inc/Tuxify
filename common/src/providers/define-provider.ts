// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type {
    ActionReaction,
    ActionReactionService,
} from "../action-reaction.js";

/**
 * Everything the platform knows about a provider, in one place: its catalog
 * (shown in the flow editor), the NATS subjects of its actions and reactions
 * (the only ones a flow step may use), and the webhook scopes it accepts.
 */
export interface ProviderManifest<Name extends string = string> {
    readonly name: Name;
    readonly title: string;
    readonly image: string;
    readonly description: string;
    /** Triggers: `provider.<name>.action.<...>` */
    readonly actions: readonly ActionReaction[];
    /** Steps run by a flow: `provider.<name>.reaction.<...>` */
    readonly reactions: readonly ActionReaction[];
    /** Scopes accepted on `POST /providers/<name>/action/<scope>`. */
    readonly webhooks: readonly string[];
}

/** Lowercase dot-separated segments, as NATS subject tokens. */
const STEP_SUFFIX = /^[a-z0-9]+(\.[a-z0-9]+)*$/;

/**
 * Declares a provider. The manifest is checked when the module loads: every
 * step must be named `provider.<name>.<type>.<...>` with its own type, and
 * names must be unique, so that a mistake fails at startup and in the tests.
 */
export function defineProvider<const Name extends string>(
    manifest: ProviderManifest<Name>,
): ProviderManifest<Name> {
    const seen = new Set<string>();
    for (const [type, steps] of [
        ["action", manifest.actions],
        ["reaction", manifest.reactions],
    ] as const) {
        const prefix = `provider.${manifest.name}.${type}.`;
        for (const step of steps) {
            if (
                step.type !== type ||
                !step.name.startsWith(prefix) ||
                !STEP_SUFFIX.test(step.name.slice(prefix.length))
            ) {
                throw new Error(
                    `${manifest.name}: ${step.name} is not a valid ${type} name (${prefix}<segments>)`,
                );
            }
            if (seen.has(step.name)) {
                throw new Error(
                    `${manifest.name}: ${step.name} is declared twice`,
                );
            }
            seen.add(step.name);
        }
    }
    return Object.freeze(manifest);
}

/** The manifest in the shape the API and the frontend use. */
export function toActionReactionService(
    manifest: ProviderManifest,
): ActionReactionService {
    return {
        name: manifest.name,
        image: manifest.image,
        title: manifest.title,
        description: manifest.description,
        actions: [...manifest.actions],
        reactions: [...manifest.reactions],
    };
}
