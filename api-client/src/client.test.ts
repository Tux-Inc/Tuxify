// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import { type FlowBody, createTuxifyClient } from "./index.js";

/** fetch that records the requests and answers with `body`. */
function fakeFetch(status: number, body: unknown) {
    const requests: Request[] = [];
    const fetch = async (input: Request) => {
        requests.push(input);
        return new Response(JSON.stringify(body), {
            status,
            headers: { "Content-Type": "application/json" },
        });
    };
    return { requests, fetch: fetch as typeof globalThis.fetch };
}

test("sends typed requests with the access token", async () => {
    const { requests, fetch } = fakeFetch(202, { queued: true });
    const api = createTuxifyClient({
        baseUrl: "https://tuxify.example/api",
        accessToken: async () => "token-1",
        fetch,
    });
    const { data } = await api.POST("/flows/actions/{actionName}", {
        params: {
            path: { actionName: "provider.google.action.gmail.receive" },
        },
        body: { subject: "Hello" },
    });
    assert.deepEqual(data, { queued: true });
    assert.equal(
        requests[0].url,
        "https://tuxify.example/api/flows/actions/provider.google.action.gmail.receive",
    );
    assert.equal(requests[0].method, "POST");
    assert.equal(requests[0].headers.get("authorization"), "Bearer token-1");
});

test("returns the API error instead of throwing", async () => {
    const { fetch } = fakeFetch(400, {
        statusCode: 400,
        message: ["data.0.name: invalid"],
    });
    const api = createTuxifyClient({
        baseUrl: "https://tuxify.example/api",
        fetch,
    });
    const body: FlowBody = { name: "My flow", enabled: false, data: [] };
    const { data, error, response } = await api.POST("/flows", { body });
    assert.equal(data, undefined);
    assert.equal(response.status, 400);
    assert.deepEqual(error?.message, ["data.0.name: invalid"]);
});

test("sends no Authorization header when signed out", async () => {
    const { requests, fetch } = fakeFetch(200, []);
    const api = createTuxifyClient({
        baseUrl: "https://tuxify.example/api",
        accessToken: () => undefined,
        fetch,
    });
    await api.GET("/providers/infos");
    assert.equal(requests[0].headers.get("authorization"), null);
});
