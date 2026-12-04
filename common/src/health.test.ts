// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { healthStatusCode, serveHealth, trustProxySetting } from "./health.js";

async function probe(
    check: Parameters<typeof serveHealth>[0],
    path = "/health",
): Promise<{ status: number; body: string }> {
    const server = serveHealth(check, 0);
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;
    try {
        const res = await fetch(`http://127.0.0.1:${port}${path}`);
        return { status: res.status, body: await res.text() };
    } finally {
        server.close();
    }
}

test("the HTTP health endpoint answers 200 when the service is up", async () => {
    const res = await probe(async () => ({
        status: "up",
        details: { database: "up" },
    }));
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(res.body), {
        status: "up",
        details: { database: "up" },
    });
});

test("it answers 503 when a dependency is down or the check fails", async () => {
    assert.equal((await probe(async () => ({ status: "down" }))).status, 503);
    const failing = await probe(async () => {
        throw new Error("database unreachable");
    });
    assert.equal(failing.status, 503);
    assert.deepEqual(JSON.parse(failing.body), { status: "down" });
});

test("it only serves GET /health", async () => {
    assert.equal(
        (await probe(async () => ({ status: "up" }), "/other")).status,
        404,
    );
    assert.equal(healthStatusCode({ status: "up" }), 200);
});

test("TRUST_PROXY accepts a number of proxies, true/false or addresses", () => {
    assert.equal(trustProxySetting(undefined), undefined);
    assert.equal(trustProxySetting(""), undefined);
    assert.equal(trustProxySetting("1"), 1);
    assert.equal(trustProxySetting("true"), true);
    assert.equal(trustProxySetting("false"), false);
    assert.equal(trustProxySetting("10.42.0.0/16"), "10.42.0.0/16");
});
