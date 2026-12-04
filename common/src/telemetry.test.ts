// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Trace context across NATS, with a real OpenTelemetry SDK whose spans stay
// in memory (this file runs in its own process: the SDK is global).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeSDK } from "@opentelemetry/sdk-node";
import {
    InMemorySpanExporter,
    SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace";
import { context, trace } from "@opentelemetry/api";
import { lastValueFrom, of, defer } from "rxjs";
import {
    CorrelationSerializer,
    REQUEST_ID_HEADER,
    RequestIdInterceptor,
    ServiceLogger,
    activeTraceIds,
    correlationHeaders,
    currentRequestId,
    inSpan,
    runWithRequestId,
} from "./index.js";
import { serviceName } from "./telemetry/sdk.js";

const exporter = new InMemorySpanExporter();
const sdk = new NodeSDK({
    serviceName: "test",
    spanProcessors: [new SimpleSpanProcessor({ exporter })],
    instrumentations: [],
});
sdk.start();
after(() => sdk.shutdown());

const tracer = trace.getTracer("test");

/** Spans are exported asynchronously: wait until the ended ones are in. */
async function finishedSpans() {
    await (trace.getTracerProvider() as any).getDelegate().forceFlush();
    return exporter.getFinishedSpans();
}

test("outgoing NATS messages carry the trace context with the request id", () => {
    tracer.startActiveSpan("gateway request", (span) => {
        const packet = { pattern: "flows.get", data: { userId: 1 }, id: "1" };
        const serialized = runWithRequestId("req-1", () =>
            new CorrelationSerializer().serialize(packet),
        );
        const traceparent = serialized.headers.get("traceparent");
        assert.match(
            traceparent,
            new RegExp(`^00-${span.spanContext().traceId}-`),
        );
        assert.equal(serialized.headers.get(REQUEST_ID_HEADER), "req-1");
        // and the JetStream messages too
        const jetstream = correlationHeaders();
        assert.equal(jetstream?.get("traceparent"), traceparent);
        span.end();
    });
});

test("without request id nor span, a message gets no header", () => {
    const serialized = new CorrelationSerializer().serialize({
        pattern: "x",
        data: {},
    });
    assert.equal(serialized.headers, undefined);
});

test("an incoming NATS message continues the sender's trace in its own span", async () => {
    exporter.reset();
    // headers written by the sender inside its span
    let senderTraceId = "";
    const headers = tracer.startActiveSpan("sender", (span) => {
        senderTraceId = span.spanContext().traceId;
        const written = runWithRequestId("req-2", () => correlationHeaders()!);
        span.end();
        return written;
    });
    let seen: { requestId?: string; traceId?: string } = {};
    const rpcContext: any = {
        getType: () => "rpc",
        switchToRpc: () => ({
            getContext: () => ({
                getHeaders: () => headers,
                getSubject: () => "flows.get",
            }),
        }),
    };
    await lastValueFrom(
        new RequestIdInterceptor().intercept(rpcContext, {
            handle: () =>
                defer(() => {
                    seen = {
                        requestId: currentRequestId(),
                        traceId: activeTraceIds()?.traceId,
                    };
                    return of("ok");
                }),
        }),
    );
    assert.equal(seen.requestId, "req-2");
    assert.equal(seen.traceId, senderTraceId);
    const consumer = (await finishedSpans()).find(
        (span) => span.name === "flows.get",
    );
    assert.ok(consumer, "a span named after the subject");
    assert.equal(consumer.spanContext().traceId, senderTraceId);
    assert.equal(consumer.attributes["messaging.system"], "nats");
});

test("inSpan records the error of the work it wraps", async () => {
    exporter.reset();
    await assert.rejects(
        inSpan(
            "flow step",
            context.active(),
            { "tuxify.step": "x" },
            async () => {
                throw new Error("GitHub is down");
            },
        ),
        /GitHub is down/,
    );
    const [span] = await finishedSpans();
    assert.equal(span.name, "flow step");
    assert.equal(span.status.code, 2); // ERROR
    assert.equal(span.events[0].name, "exception");
});

test("JSON log lines carry the ids of the active trace", () => {
    process.env.LOG_FORMAT = "json";
    const logger = new ServiceLogger("flows");
    tracer.startActiveSpan("work", (span) => {
        const line = (logger as any).getJsonLogObject("hello", {
            context: "Test",
            logLevel: "log",
        });
        assert.equal(line.traceId, span.spanContext().traceId);
        assert.equal(line.spanId, span.spanContext().spanId);
        span.end();
    });
    delete process.env.LOG_FORMAT;
});

test("the service name comes from OTEL_SERVICE_NAME or the package", () => {
    const dir = mkdtempSync(join(tmpdir(), "svc-"));
    writeFileSync(join(dir, "package.json"), '{"name":"@tuxify/flows"}');
    assert.equal(serviceName(dir), "flows");
    process.env.OTEL_SERVICE_NAME = "custom";
    assert.equal(serviceName(dir), "custom");
    delete process.env.OTEL_SERVICE_NAME;
});
