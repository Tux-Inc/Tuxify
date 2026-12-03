// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { z } from "zod";
import {
    CallbackQuerySchema,
    ErrorSchema,
    FlowBodySchema,
    FlowQueuedSchema,
    FlowSchema,
    HealthSchema,
    PROVIDER_NAMES,
    ProviderCatalogEntrySchema,
} from "@tuxify/common";

/**
 * OpenAPI 3.1 document of the gateway, generated from the schemas that
 * validate its requests (@tuxify/common), so the contract cannot drift from
 * the code. Zod writes JSON Schema 2020-12, the dialect of OpenAPI 3.1.
 * Served on GET /openapi.json and written to api-client/openapi.json, from
 * which the typed client is generated.
 */

type Json = Record<string, unknown>;

/** JSON Schema of a request ("input") or a response ("output"). */
function jsonSchema(schema: z.ZodType, io: "input" | "output"): Json {
    const { $schema: _dialect, ...rest } = z.toJSONSchema(schema, {
        io,
        unrepresentable: "any",
    }) as Json;
    return rest;
}

const ref = (name: string): Json => ({
    $ref: `#/components/schemas/${name}`,
});
const json = (schema: Json, description: string): Json => ({
    description,
    content: { "application/json": { schema } },
});
const arrayOf = (schema: Json): Json => ({ type: "array", items: schema });
const pathParam = (name: string, schema: Json): Json => ({
    name,
    in: "path",
    required: true,
    schema,
});

export function buildOpenApiDocument(): Json {
    const security = [{ bearerAuth: [] }];
    const errors = {
        400: json(ref("Error"), "Invalid request"),
        401: json(ref("Error"), "Missing or invalid access token"),
    };
    const flowId = pathParam("id", { type: "string", format: "uuid" });
    const provider = pathParam("provider", {
        type: "string",
        enum: [...PROVIDER_NAMES],
    });
    const callbackQuery = jsonSchema(CallbackQuerySchema, "input") as {
        properties: Record<string, Json>;
        required?: string[];
    };

    return {
        openapi: "3.1.0",
        info: {
            title: "Tuxify API",
            version: "1.0.0",
            description:
                "Gateway of Tuxify (flows and providers). Sign-in and accounts: auth service, /api/auth (its own Swagger at /api/docs in development).",
        },
        servers: [{ url: "/api", description: "Behind the ingress" }],
        paths: {
            "/flows": {
                get: {
                    tags: ["flows"],
                    summary: "Flows of the signed-in user",
                    security,
                    responses: {
                        200: json(arrayOf(ref("Flow")), "The flows"),
                        ...errors,
                    },
                },
                post: {
                    tags: ["flows"],
                    summary: "Create a flow",
                    description:
                        "Steps must be declared by a provider, with their declared inputs. A disabled flow is a draft and may miss values; an enabled flow must give every required input.",
                    security,
                    requestBody: {
                        required: true,
                        ...json(ref("FlowBody"), "The new flow"),
                    },
                    responses: {
                        201: json(ref("Flow"), "The created flow"),
                        ...errors,
                    },
                },
            },
            "/flows/{id}": {
                parameters: [flowId],
                get: {
                    tags: ["flows"],
                    summary: "A flow of the signed-in user",
                    security,
                    responses: {
                        200: json(ref("Flow"), "The flow"),
                        ...errors,
                    },
                },
                put: {
                    tags: ["flows"],
                    summary: "Update a flow",
                    security,
                    requestBody: {
                        required: true,
                        ...json(ref("FlowBody"), "The flow"),
                    },
                    responses: {
                        200: json(ref("Flow"), "The updated flow"),
                        ...errors,
                    },
                },
                delete: {
                    tags: ["flows"],
                    summary: "Delete a flow",
                    security,
                    responses: {
                        200: json(ref("Flow"), "The deleted flow"),
                        ...errors,
                    },
                },
            },
            "/flows/actions/{actionName}": {
                post: {
                    tags: ["flows"],
                    summary: "Trigger the flows starting with an action",
                    description:
                        "Stores the trigger (NATS JetStream); the flows run in the background.",
                    security,
                    parameters: [pathParam("actionName", { type: "string" })],
                    requestBody: json(
                        { type: "object", additionalProperties: {} },
                        "Outputs of the action, given to the next steps",
                    ),
                    responses: {
                        202: json(ref("FlowQueued"), "Trigger stored"),
                        ...errors,
                    },
                },
            },
            "/providers/infos": {
                get: {
                    tags: ["providers"],
                    summary: "Catalog of the providers (actions and reactions)",
                    responses: {
                        200: json(
                            arrayOf(ref("ProviderCatalogEntry")),
                            "The catalog",
                        ),
                    },
                },
            },
            "/providers": {
                get: {
                    tags: ["providers"],
                    summary:
                        "Catalog, with the providers linked by the signed-in user",
                    security,
                    responses: {
                        200: json(
                            arrayOf(ref("ProviderCatalogEntry")),
                            "The catalog with isConnected",
                        ),
                        ...errors,
                    },
                },
            },
            "/providers/{provider}/add": {
                get: {
                    tags: ["providers"],
                    summary: "Start linking a provider account",
                    description:
                        "Returns the authorization URL to open; sets the linking cookie checked by the callback.",
                    security,
                    parameters: [provider],
                    responses: {
                        200: json({ type: "string" }, "Authorization URL"),
                        503: json(
                            ref("Error"),
                            "Provider linking is not configured",
                        ),
                        ...errors,
                    },
                },
            },
            "/providers/{provider}/callback": {
                get: {
                    tags: ["providers"],
                    summary:
                        "End of the OAuth linking (redirect from the provider)",
                    parameters: [
                        provider,
                        ...Object.entries(callbackQuery.properties).map(
                            ([name, schema]) => ({
                                name,
                                in: "query",
                                required:
                                    callbackQuery.required?.includes(name) ??
                                    false,
                                schema,
                            }),
                        ),
                    ],
                    responses: {
                        302: { description: "Redirect to the frontend" },
                        400: errors[400],
                        403: json(
                            ref("Error"),
                            "Invalid or expired linking request",
                        ),
                    },
                },
            },
            "/providers/{provider}": {
                delete: {
                    tags: ["providers"],
                    summary: "Unlink a provider account",
                    security,
                    parameters: [provider],
                    responses: {
                        200: json({ type: "string" }, "Unlinked"),
                        404: json(
                            ref("Error"),
                            "No account of this provider is linked",
                        ),
                        ...errors,
                    },
                },
            },
            "/providers/{provider}/action/{scope}": {
                post: {
                    tags: ["webhooks"],
                    summary:
                        "Notifications of the providers (Gmail push, Microsoft Graph)",
                    description:
                        "Called by Google and Microsoft, not by clients. Only the scopes declared in the provider manifests are accepted.",
                    parameters: [
                        provider,
                        pathParam("scope", { type: "string" }),
                    ],
                    requestBody: json(
                        {},
                        "Notification as sent by the provider",
                    ),
                    responses: {
                        202: { description: "Notification accepted" },
                        200: {
                            description:
                                "Microsoft Graph validation token echoed",
                        },
                        401: errors[401],
                        404: json(ref("Error"), "Unknown webhook"),
                    },
                },
            },
            "/health": {
                get: {
                    tags: ["service"],
                    summary: "Health of every service",
                    responses: {
                        200: json(ref("Health"), "Every service is up"),
                        503: json(ref("Health"), "A service is down"),
                    },
                },
            },
            "/openapi.json": {
                get: {
                    tags: ["service"],
                    summary: "This document",
                    responses: { 200: { description: "OpenAPI 3.1 document" } },
                },
            },
        },
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Access token from POST /api/auth/sign-in",
                },
            },
            schemas: {
                Flow: jsonSchema(FlowSchema, "output"),
                FlowBody: jsonSchema(FlowBodySchema, "input"),
                FlowQueued: jsonSchema(FlowQueuedSchema, "output"),
                ProviderCatalogEntry: jsonSchema(
                    ProviderCatalogEntrySchema,
                    "output",
                ),
                Health: jsonSchema(HealthSchema, "output"),
                Error: jsonSchema(ErrorSchema, "output"),
            },
        },
    };
}
