// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import "reflect-metadata";
import { test } from "node:test";
import { stripVTControlCharacters } from "node:util";
import assert from "node:assert/strict";
import { lastValueFrom, of, defer } from "rxjs";
import { headers as natsHeaders } from "@nats-io/transport-node";
import {
    REQUEST_ID_HEADER,
    RequestIdInterceptor,
    currentRequestId,
    requestIdFrom,
    requestIdMiddleware,
    runWithRequestId,
    sanitizeRequestId,
} from "./correlation.js";
import { CorrelationSerializer } from "./nats.js";
import { ServiceLogger, jsonLogs, logLevels } from "./logger.js";

test("only short and harmless ids are accepted from outside", () => {
    assert.equal(sanitizeRequestId("abc-123_x.y:z"), "abc-123_x.y:z");
    assert.equal(sanitizeRequestId(["first", "second"]), "first");
    assert.equal(sanitizeRequestId("with space"), undefined);
    assert.equal(sanitizeRequestId("a\nfake log line"), undefined);
    assert.equal(sanitizeRequestId("x".repeat(129)), undefined);
    assert.equal(sanitizeRequestId(42), undefined);
    assert.match(requestIdFrom("bad id"), /^[0-9a-f-]{36}$/);
});

test("the gateway middleware keeps a valid id, returns it and runs the request with it", () => {
    let seen: string | undefined;
    const sent: Record<string, string> = {};
    requestIdMiddleware(
        { headers: { [REQUEST_ID_HEADER]: "from-client" } },
        { setHeader: (name, value) => (sent[name] = value) },
        () => (seen = currentRequestId()),
    );
    assert.equal(seen, "from-client");
    assert.equal(sent["X-Request-Id"], "from-client");
    assert.equal(currentRequestId(), undefined);
});

test("outgoing NATS messages carry the id of the current request", () => {
    const serializer = new CorrelationSerializer();
    const packet = { pattern: "flows.get", data: { userId: 1 }, id: "1" };

    const without = serializer.serialize(packet);
    assert.equal(without.headers, undefined);

    const withId = runWithRequestId("req-1", () =>
        serializer.serialize(packet),
    );
    assert.equal(withId.headers.get(REQUEST_ID_HEADER), "req-1");
    // the payload itself is unchanged (NestJS 12 serializes it to a JSON string)
    assert.deepEqual(JSON.parse(withId.data), packet);
});

test("incoming NATS messages run with the id of their header", async () => {
    const headers = natsHeaders();
    headers.set(REQUEST_ID_HEADER, "req-2");
    const context: any = {
        getType: () => "rpc",
        switchToRpc: () => ({
            getContext: () => ({ getHeaders: () => headers }),
        }),
    };
    const seen = await lastValueFrom(
        new RequestIdInterceptor().intercept(context, {
            handle: () => defer(() => of(currentRequestId())),
        }),
    );
    assert.equal(seen, "req-2");
});

test("HTTP requests that did not go through the gateway get an id too", async () => {
    const replied: Record<string, string> = {};
    const context: any = {
        getType: () => "http",
        switchToHttp: () => ({
            getRequest: () => ({ headers: {} }),
            getResponse: () => ({
                header: (n: string, v: string) => (replied[n] = v),
            }),
        }),
    };
    const seen = await lastValueFrom(
        new RequestIdInterceptor().intercept(context, {
            handle: () => defer(() => of(currentRequestId())),
        }),
    );
    assert.match(String(seen), /^[0-9a-f-]{36}$/);
    assert.equal(replied["X-Request-Id"], seen);
});

test("LOG_LEVEL selects a level and everything more severe", () => {
    assert.deepEqual(logLevels("warn"), ["fatal", "error", "warn"]);
    assert.deepEqual(logLevels("info"), ["fatal", "error", "warn", "log"]);
    assert.deepEqual(logLevels(undefined), ["fatal", "error", "warn", "log"]);
    assert.deepEqual(logLevels("DEBUG"), [
        "fatal",
        "error",
        "warn",
        "log",
        "debug",
    ]);
    assert.equal(logLevels("trace").length, 6);
    assert.deepEqual(logLevels("nonsense"), ["fatal", "error", "warn", "log"]);
    assert.equal(jsonLogs(undefined, "production"), true);
    assert.equal(jsonLogs(undefined, "dev"), false);
    assert.equal(jsonLogs("text", "production"), false);
});

test("JSON log lines name the service and the request", () => {
    const previous = process.env.LOG_FORMAT;
    process.env.LOG_FORMAT = "json";
    const lines: string[] = [];
    const write = process.stdout.write;
    process.stdout.write = ((chunk: string) => (
        lines.push(String(chunk)),
        true
    )) as any;
    try {
        const logger = new ServiceLogger("flows");
        runWithRequestId("req-3", () =>
            logger.log("flow started", "FlowsService"),
        );
        logger.log("no request");
    } finally {
        process.stdout.write = write;
        process.env.LOG_FORMAT = previous;
    }
    const [inRequest, outside] = lines.map((line) => JSON.parse(line));
    assert.equal(inRequest.service, "flows");
    assert.equal(inRequest.requestId, "req-3");
    assert.equal(inRequest.context, "FlowsService");
    assert.equal(inRequest.message, "flow started");
    assert.equal(inRequest.level, "log");
    assert.equal(outside.requestId, undefined);
});

test("an HTTP application connects NATS with the interceptor, before its handlers are registered", async () => {
    const { connectNatsMicroservice } = await import("./nats.js");
    const calls: string[] = [];
    let hybridOptions: unknown;
    const microservice = {
        useGlobalInterceptors: (interceptor: unknown) =>
            calls.push(
                interceptor instanceof RequestIdInterceptor
                    ? "interceptor"
                    : "other",
            ),
        setIsInitHookCalled: (value: boolean) =>
            calls.push(`initHookCalled=${value}`),
    };
    connectNatsMicroservice({
        connectMicroservice: (_options, hybrid) => (
            (hybridOptions = hybrid),
            microservice
        ),
    });
    // deferred: the handlers are registered at startAllMicroservices(), after the interceptor
    assert.deepEqual(hybridOptions, { deferInitialization: true });
    assert.deepEqual(calls, ["interceptor", "initHookCalled=true"]);
});

test("text log lines (development) show the service and the request id", () => {
    const previous = process.env.LOG_FORMAT;
    process.env.LOG_FORMAT = "text";
    const lines: string[] = [];
    const write = process.stdout.write;
    process.stdout.write = ((chunk: string) => (
        lines.push(String(chunk)),
        true
    )) as any;
    try {
        const logger = new ServiceLogger("gateway");
        runWithRequestId("req-5", () =>
            logger.log("forwarded", "FlowsController"),
        );
    } finally {
        process.stdout.write = write;
        process.env.LOG_FORMAT = previous;
    }
    const line = stripVTControlCharacters(lines.join(""));
    assert.match(line, /^\[gateway\] /);
    assert.match(line, /\[FlowsController\] \[req-5\] forwarded/);
});
