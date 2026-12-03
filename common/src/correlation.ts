// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import type {
    CallHandler,
    ExecutionContext,
    NestInterceptor,
} from "@nestjs/common";
import { Observable } from "rxjs";
import {
    SpanKind,
    SpanStatusCode,
    context as otelContext,
    trace,
} from "@opentelemetry/api";
import { extractTraceContext, tracer } from "./telemetry/propagation.js";

/**
 * Correlation id of a request: assigned by the gateway (or taken from a valid
 * X-Request-Id header), sent along every NATS message as a header, and written
 * in every log line, so one request can be followed across the services.
 */
export const REQUEST_ID_HEADER = "x-request-id";

const storage = new AsyncLocalStorage<string>();

/** Id of the request being handled, if any. */
export function currentRequestId(): string | undefined {
    return storage.getStore();
}

/** Runs fn (and everything it starts) with this request id. */
export function runWithRequestId<T>(requestId: string, fn: () => T): T {
    return storage.run(requestId, fn);
}

/** Accepts an id coming from outside only if it is short and harmless. */
export function sanitizeRequestId(value: unknown): string | undefined {
    const id = Array.isArray(value) ? value[0] : value;
    return typeof id === "string" && /^[\w.:-]{1,128}$/.test(id)
        ? id
        : undefined;
}

/** The id sent by the client when it is valid, otherwise a new one. */
export function requestIdFrom(value: unknown): string {
    return sanitizeRequestId(value) ?? randomUUID();
}

/**
 * Express middleware of the gateway: runs before the guards, which already
 * call the other services, and returns the id in the response.
 */
export function requestIdMiddleware(
    req: { headers: Record<string, unknown> },
    res: { setHeader(name: string, value: string): unknown },
    next: () => void,
): void {
    const requestId = requestIdFrom(req.headers[REQUEST_ID_HEADER]);
    res.setHeader("X-Request-Id", requestId);
    runWithRequestId(requestId, next);
}

/**
 * Restores the id of incoming NATS messages (header set by the sender) and,
 * for HTTP requests that did not go through the gateway middleware, takes it
 * from the X-Request-Id header or creates one.
 */
export class RequestIdInterceptor implements NestInterceptor {
    intercept(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<unknown> {
        if (currentRequestId()) return next.handle();
        if (context.getType() === "rpc")
            return this.interceptRpc(context, next);
        let requestId: string | undefined;
        if (context.getType() === "http") {
            const http = context.switchToHttp();
            requestId = requestIdFrom(
                http.getRequest()?.headers?.[REQUEST_ID_HEADER],
            );
            const reply = http.getResponse();
            if (typeof reply?.header === "function") {
                reply.header("X-Request-Id", requestId);
            } else if (typeof reply?.setHeader === "function") {
                reply.setHeader("X-Request-Id", requestId);
            }
        }
        if (!requestId) return next.handle();
        const id = requestId;
        return new Observable((subscriber) =>
            runWithRequestId(id, () => next.handle().subscribe(subscriber)),
        );
    }

    /**
     * A NATS message: runs the handler with the request id of its headers and
     * in a span that continues the sender's trace (no-op without the SDK).
     */
    private interceptRpc(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<unknown> {
        const rpc = context.switchToRpc().getContext();
        const headers = rpc?.getHeaders?.();
        const subject: string = rpc?.getSubject?.() ?? "nats";
        const requestId = sanitizeRequestId(headers?.get?.(REQUEST_ID_HEADER));
        const parent = extractTraceContext(headers);
        return new Observable((subscriber) => {
            const span = tracer().startSpan(
                subject,
                {
                    kind: SpanKind.CONSUMER,
                    attributes: {
                        "messaging.system": "nats",
                        "messaging.destination.name": subject,
                    },
                },
                parent,
            );
            const run = () =>
                otelContext.with(trace.setSpan(parent, span), () =>
                    next.handle().subscribe({
                        next: (value) => subscriber.next(value),
                        error: (error: unknown) => {
                            span.recordException(error as Error);
                            span.setStatus({ code: SpanStatusCode.ERROR });
                            span.end();
                            subscriber.error(error);
                        },
                        complete: () => {
                            span.end();
                            subscriber.complete();
                        },
                    }),
                );
            return requestId ? runWithRequestId(requestId, run) : run();
        });
    }
}
