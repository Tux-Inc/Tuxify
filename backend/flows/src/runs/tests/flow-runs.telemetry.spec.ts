// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Traces and metrics of the flow engine, with a real OpenTelemetry SDK kept
// in memory. The SDK must start before the engine is imported (metrics have
// no proxy: instruments created before the SDK would stay no-op).
import { NodeSDK } from "@opentelemetry/sdk-node";
import {
    InMemorySpanExporter,
    SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace";
import {
    AggregationTemporality,
    InMemoryMetricExporter,
    PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";
import { trace } from "@opentelemetry/api";
import { of, throwError } from "rxjs";

const spans = new InMemorySpanExporter();
const metricExporter = new InMemoryMetricExporter(
    AggregationTemporality.CUMULATIVE,
);
const metricReader = new PeriodicExportingMetricReader({
    exporter: metricExporter,
    exportIntervalMillis: 60_000,
});
const sdk = new NodeSDK({
    serviceName: "flows-test",
    spanProcessors: [new SimpleSpanProcessor({ exporter: spans })],
    metricReaders: [metricReader],
    instrumentations: [],
});
sdk.start();
afterAll(() => sdk.shutdown());

const { correlationHeaders, runWithRequestId } = await import("@tuxify/common");
const { FlowsService } = await import("../../flows.service.js");
const { FlowRunner } = await import("../flow-runner.service.js");
const { FlowRunsService } = await import("../flow-runs.service.js");

const TRIGGER = "provider.google.action.gmail.receive";
const SEND = "provider.google.reaction.gmail.send";
const inputs = ["from", "to", "subject", "body"].map((name) => ({
    name,
    value: "x",
}));
const flow = {
    _id: "0b7f5c2e-4f6e-4c8a-9a39-2f1d7f1d2a10",
    userId: 42,
    data: [
        { uuid: "a", type: "action", name: TRIGGER, inputs: [] },
        { uuid: "b", type: "reaction", name: SEND, inputs },
    ],
};

const message = (payload: unknown, headers?: unknown, deliveryCount = 1) => ({
    outcome: "pending",
    subject: "events.flows.trigger",
    headers,
    info: { deliveryCount, streamSequence: 1 },
    json: () => JSON.parse(JSON.stringify(payload)),
    string: () => JSON.stringify(payload),
    ack() {
        this.outcome = "ack";
    },
    nak(delay: number) {
        this.outcome = `nak:${delay}`;
    },
    term() {
        this.outcome = "term";
    },
});

async function finishedSpans() {
    await (trace.getTracerProvider() as any).getDelegate().forceFlush();
    return spans.getFinishedSpans();
}

async function metricPoints(name: string) {
    await metricReader.forceFlush();
    const all = metricExporter
        .getMetrics()
        .flatMap((r) => r.scopeMetrics.flatMap((s) => s.metrics));
    return (
        all.filter((m) => m.descriptor.name === name).at(-1)?.dataPoints ?? []
    );
}

describe("Flow engine telemetry", () => {
    it("continues the trace of the request through the trigger and its steps", async () => {
        let reply = () => of({ id: "m1" }) as any;
        const nats = { send: () => reply(), emit: () => of(undefined) };
        const model: any = {
            find: () =>
                Object.assign(Promise.resolve([flow]), {
                    lean: async () => [flow],
                }),
            updateOne: async () => undefined,
        };
        const runs = new FlowRunsService(
            new FlowsService(model, nats as any),
            new FlowRunner(model, nats as any),
        );
        const published: { data: any; headers: any }[] = [];
        (runs as any).js = {
            publish: async (_subject: string, data: string, options: any) =>
                published.push({
                    data: JSON.parse(data),
                    headers: options.headers,
                }),
        };

        // the request that stored the trigger (gateway, google...)
        let requestTraceId = "";
        const triggerHeaders = trace
            .getTracer("test")
            .startActiveSpan("POST /flows/actions", (span) => {
                requestTraceId = span.spanContext().traceId;
                const headers = runWithRequestId("req-1", () =>
                    correlationHeaders(),
                );
                span.end();
                return headers;
            });

        await runs.handleTrigger(
            message(
                { userId: 42, actionName: TRIGGER, data: {} },
                triggerHeaders,
            ) as any,
        );
        // the step message carries the trace on
        const step = published[0];
        await runs.handleStep(message(step.data, step.headers) as any);

        // a failing attempt of the same step
        reply = () => throwError(() => ({ message: "Gmail is down" }));
        await runs.handleStep(message(step.data, step.headers, 2) as any);

        const finished = await finishedSpans();
        const names = finished.map((s) => s.name);
        expect(names).toEqual(
            expect.arrayContaining(["flow trigger", `flow step ${SEND}`]),
        );
        for (const span of finished.filter((s) => s.name.startsWith("flow"))) {
            expect(span.spanContext().traceId).toBe(requestTraceId);
        }
        const failed = finished.filter(
            (s) => s.name === `flow step ${SEND}`,
        )[1];
        expect(failed.status).toMatchObject({
            code: 2,
            message: "Gmail is down",
        });
        expect(failed.attributes).toMatchObject({
            "tuxify.flow.id": flow._id,
            "tuxify.step.name": SEND,
        });

        const steps = await metricPoints("tuxify.flow.steps");
        expect(
            steps.map((p) => [
                p.attributes.provider,
                p.attributes.outcome,
                p.value,
            ]),
        ).toEqual(
            expect.arrayContaining([
                ["google", "ok", 1],
                ["google", "retry", 1],
            ]),
        );
        const runsDone = await metricPoints("tuxify.flow.runs");
        expect(runsDone.map((p) => [p.attributes.outcome, p.value])).toEqual([
            ["done", 1],
        ]);
        const triggers = await metricPoints("tuxify.flow.triggers");
        expect(triggers[0]).toMatchObject({
            attributes: { action: TRIGGER },
            value: 1,
        });
    });
});
