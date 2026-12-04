// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import {
    CallHandler,
    ExecutionContext,
    GatewayTimeoutException,
    Injectable,
    NestInterceptor,
    ServiceUnavailableException,
} from "@nestjs/common";
import {
    Observable,
    OperatorFunction,
    TimeoutError,
    catchError,
    throwError,
    timeout,
} from "rxjs";

/** Longest time a request waits for a service over NATS (NATS_REQUEST_TIMEOUT_MS). */
export const natsRequestTimeout = (): number =>
    Number(process.env.NATS_REQUEST_TIMEOUT_MS) || 10_000;

/** Nest NATS client error when no service listens to the subject (service stopped). */
const NO_SUBSCRIBERS = "Empty response. There are no subscribers listening";

/**
 * Fails with 504 instead of waiting forever for a service that does not answer,
 * and with 503 when no service listens at all (it used to be a generic 500).
 */
export function withNatsTimeout<T>(
    ms = natsRequestTimeout(),
): OperatorFunction<T, T> {
    return (source) =>
        source.pipe(
            timeout(ms),
            catchError((error) =>
                throwError(() => {
                    if (error instanceof TimeoutError) {
                        return new GatewayTimeoutException(
                            "A service did not answer in time",
                        );
                    }
                    if (
                        String(error?.message ?? "").startsWith(NO_SUBSCRIBERS)
                    ) {
                        return new ServiceUnavailableException(
                            "A service is not available",
                        );
                    }
                    return error;
                }),
            ),
        );
}

/**
 * Applies withNatsTimeout to every HTTP handler of the gateway. Without it, a
 * request kept its connection open forever when a service was down.
 */
@Injectable()
export class NatsTimeoutInterceptor implements NestInterceptor {
    intercept(
        _context: ExecutionContext,
        next: CallHandler,
    ): Observable<unknown> {
        return next.handle().pipe(withNatsTimeout());
    }
}
