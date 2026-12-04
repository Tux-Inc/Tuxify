// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import createClient, { type Client } from "openapi-fetch";
import type { components, paths } from "./schema.js";

/**
 * Typed client of the Tuxify gateway API. The types come from the OpenAPI
 * document of the gateway (openapi.json), itself generated from the schemas
 * that validate the requests (@tuxify/common): paths, bodies and responses
 * are checked by TypeScript.
 *
 *   const api = createTuxifyClient({
 *       baseUrl: "https://tuxify.tux-inc.com/api",
 *       accessToken: () => auth.accessToken,
 *   });
 *   const { data, error } = await api.GET("/flows/{id}", {
 *       params: { path: { id } },
 *   });
 */

export type { components, paths };

type Schemas = components["schemas"];
export type Flow = Schemas["Flow"];
export type FlowBody = Schemas["FlowBody"];
export type FlowStep = Flow["data"][number];
export type ProviderCatalogEntry = Schemas["ProviderCatalogEntry"];
export type ApiError = Schemas["Error"];
export type Health = Schemas["Health"];

export type TuxifyClient = Client<paths>;

export interface TuxifyClientOptions {
    /** URL of the gateway, e.g. https://tuxify.tux-inc.com/api */
    baseUrl: string;
    /** Current access token (sent as a bearer token), if signed in. */
    accessToken?: () =>
        string | null | undefined | Promise<string | null | undefined>;
    /** fetch to use (default: the global one). */
    fetch?: typeof globalThis.fetch;
}

export function createTuxifyClient(options: TuxifyClientOptions): TuxifyClient {
    const client = createClient<paths>({
        baseUrl: options.baseUrl,
        ...(options.fetch ? { fetch: options.fetch } : {}),
    });
    const { accessToken } = options;
    if (accessToken) {
        client.use({
            async onRequest({ request }) {
                const token = await accessToken();
                if (token)
                    request.headers.set("Authorization", `Bearer ${token}`);
                return request;
            },
        });
    }
    return client;
}
