// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import {
    type Attributes,
    type Context,
    type Span,
    SpanKind,
    SpanStatusCode,
    context,
    propagation,
    trace,
} from "@opentelemetry/api";

/**
 * Trace context across NATS: the W3C traceparent (and tracestate) travel in
 * the NATS headers, next to x-request-id. Without the OpenTelemetry SDK
 * (OTEL_EXPORTER_OTLP_ENDPOINT not set) every call here is a no-op.
 */

/** NATS headers, as seen by the propagator (MsgHdrs of nats.js). */
interface HeaderCarrier {
    set(key: string, value: string): void;
    get(key: string): string;
    keys(): string[];
}

const setter = {
    set: (carrier: HeaderCarrier, key: string, value: string) =>
        carrier.set(key, value),
};

const getter = {
    get: (carrier: HeaderCarrier | undefined, key: string) =>
        carrier?.get?.(key) || undefined,
    keys: (carrier: HeaderCarrier | undefined) => carrier?.keys?.() ?? [],
};

/** Writes the active trace context into outgoing NATS headers. */
export function injectTraceContext(headers: HeaderCarrier): void {
    propagation.inject(context.active(), headers, setter);
}

/** Trace context carried by incoming NATS headers (or the active one). */
export function extractTraceContext(headers: unknown): Context {
    return propagation.extract(
        context.active(),
        headers as HeaderCarrier | undefined,
        getter,
    );
}

export const tracer = () => trace.getTracer("tuxify");

/**
 * Runs fn in a new span, child of `parent`, that ends with fn; an error is
 * recorded on the span and thrown again.
 */
export function inSpan<T>(
    name: string,
    parent: Context,
    attributes: Attributes,
    fn: (span: Span) => Promise<T>,
    kind: SpanKind = SpanKind.CONSUMER,
): Promise<T> {
    return tracer().startActiveSpan(
        name,
        { kind, attributes },
        parent,
        async (span) => {
            try {
                return await fn(span);
            } catch (error) {
                span.recordException(error as Error);
                span.setStatus({
                    code: SpanStatusCode.ERROR,
                    message:
                        error instanceof Error ? error.message : String(error),
                });
                throw error;
            } finally {
                span.end();
            }
        },
    );
}

/** Ids of the active span, for the log lines (none without the SDK). */
export function activeTraceIds():
    { traceId: string; spanId: string } | undefined {
    const span = trace.getActiveSpan()?.spanContext();
    return span && trace.isSpanContextValid(span)
        ? { traceId: span.traceId, spanId: span.spanId }
        : undefined;
}
