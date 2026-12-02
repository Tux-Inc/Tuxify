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
        let requestId: string | undefined;
        if (context.getType() === "rpc") {
            const headers = context.switchToRpc().getContext()?.getHeaders?.();
            requestId = sanitizeRequestId(headers?.get?.(REQUEST_ID_HEADER));
        } else if (context.getType() === "http") {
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
}
