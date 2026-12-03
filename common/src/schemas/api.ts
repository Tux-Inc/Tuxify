// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { z } from "zod";
import { isProviderStepName } from "../providers-registry.js";
import { stepInputIssues } from "./step-inputs.js";

/**
 * Contracts of the gateway API, shared by the validation of the gateway, its
 * OpenAPI document and the typed client (@tuxify/api-client). Unknown fields
 * are removed when parsing, so a client cannot set userId, _id, lastRun...
 */

// ---------------------------------------------------------------- flows

export const FlowStepInputSchema = z.object({
    name: z.string().max(100),
    title: z.string().max(200).optional(),
    placeholder: z.string().max(500).optional(),
    required: z.boolean().optional(),
    /** A value, or a reference to an output: {{flow.step.<uuid>.<output>}} */
    value: z.string().max(10000).optional(),
});

export const FlowStepOutputSchema = z.object({
    name: z.string().max(100),
    title: z.string().max(200).optional(),
});

export const FlowStepSchema = z
    .object({
        uuid: z.string().max(100).optional(),
        type: z.enum(["action", "reaction"]),
        /** NATS subject of the step: only the steps declared by a provider. */
        name: z.string().max(200),
        title: z.string().max(200).optional(),
        description: z.string().max(2000).optional(),
        /** Display data of the provider (name, image...), kept as sent. */
        service: z.record(z.string(), z.unknown()).optional(),
        inputs: z.array(FlowStepInputSchema).max(50).default([]),
        outputs: z.array(FlowStepOutputSchema).max(50).optional(),
    })
    .superRefine((step, ctx) => {
        if (!isProviderStepName(step.name, step.type)) {
            ctx.addIssue({
                code: "custom",
                path: ["name"],
                message:
                    "name must be an action or a reaction declared by a provider, matching the step type",
            });
        }
    });

/** Body of POST /flows and PUT /flows/:id. */
export const FlowBodySchema = z
    .object({
        name: z.string().max(100),
        description: z.string().max(2000).optional(),
        data: z.array(FlowStepSchema).max(50).optional(),
        enabled: z.boolean().optional(),
        isValid: z.boolean().optional(),
    })
    .superRefine((flow, ctx) => {
        // a draft (disabled flow) may miss values; an enabled flow must be complete
        flow.data?.forEach((step, index) => {
            if (!isProviderStepName(step.name, step.type)) return;
            for (const message of stepInputIssues(step, {
                requireValues: flow.enabled === true,
            })) {
                ctx.addIssue({
                    code: "custom",
                    path: ["data", index, "inputs"],
                    message,
                });
            }
        });
    });

export type FlowBody = z.infer<typeof FlowBodySchema>;
export type FlowStepBody = z.infer<typeof FlowStepSchema>;

/** A stored flow, as returned by the API. */
export const FlowSchema = z.object({
    _id: z.uuid(),
    userId: z.number().int(),
    name: z.string(),
    description: z.string().optional(),
    data: z.array(FlowStepSchema),
    enabled: z.boolean(),
    isValid: z.boolean().optional(),
    lastRun: z.iso.datetime().optional(),
    createdAt: z.iso.datetime().optional(),
    updatedAt: z.iso.datetime().optional(),
});

export const FlowQueuedSchema = z.object({ queued: z.literal(true) });

// ------------------------------------------------------------ providers

export const ActionReactionInputSchema = z.object({
    name: z.string(),
    title: z.string(),
    placeholder: z.string(),
    required: z.boolean(),
    value: z.string().optional(),
});

export const ActionReactionOutputSchema = z.object({
    name: z.string(),
    title: z.string(),
});

export const ActionReactionSchema = z.object({
    name: z.string(),
    type: z.enum(["action", "reaction"]),
    title: z.string(),
    description: z.string(),
    inputs: z.array(ActionReactionInputSchema),
    outputs: z.array(ActionReactionOutputSchema),
});

/** A provider of the catalog; isConnected only for the signed-in user. */
export const ProviderCatalogEntrySchema = z.object({
    name: z.string(),
    image: z.string(),
    title: z.string(),
    description: z.string(),
    actions: z.array(ActionReactionSchema),
    reactions: z.array(ActionReactionSchema),
    isConnected: z.boolean().optional(),
});

/** Query of GET /providers/:provider/callback (end of the OAuth linking). */
export const CallbackQuerySchema = z.object({
    code: z.string().max(2048),
    state: z.string().max(512),
});

export type CallbackQuery = z.infer<typeof CallbackQuerySchema>;

// --------------------------------------------------------------- others

export const HealthSchema = z.object({
    status: z.enum(["up", "down"]),
    services: z.record(
        z.string(),
        z.object({
            status: z.enum(["up", "down"]),
            details: z.record(z.string(), z.unknown()).optional(),
        }),
    ),
});

export const ErrorSchema = z.object({
    statusCode: z.number().int(),
    message: z.union([z.string(), z.array(z.string())]),
    error: z.string().optional(),
});
