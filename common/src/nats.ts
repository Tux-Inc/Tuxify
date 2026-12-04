// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import {
    NatsRecord,
    NatsRecordBuilder,
    type NestMicroservice,
    Transport,
} from "@nestjs/microservices";
import { NatsRecordSerializer } from "@nestjs/microservices/serializers/index.js";
import { type MsgHdrs, headers as natsHeaders } from "@nats-io/transport-node";
import { injectTraceContext } from "./telemetry/propagation.js";
import {
    REQUEST_ID_HEADER,
    RequestIdInterceptor,
    currentRequestId,
} from "./correlation.js";

/**
 * Adds the correlation headers to outgoing NATS headers: the id of the
 * request being handled and the trace context (OpenTelemetry). Returns false
 * when there is nothing to add.
 */
export function addCorrelationHeaders(headers: MsgHdrs): boolean {
    const requestId = currentRequestId();
    if (requestId && !headers.has(REQUEST_ID_HEADER)) {
        headers.set(REQUEST_ID_HEADER, requestId);
    }
    injectTraceContext(headers);
    return headers.keys().length > 0;
}

/**
 * Sends the id of the request being handled and the trace context as NATS
 * headers with every message (requests and events), so the receiving
 * service logs the same id and continues the same trace.
 */
export class CorrelationSerializer extends NatsRecordSerializer {
    serialize(packet: any): any {
        const isRecord = packet?.data instanceof NatsRecord;
        const headers: MsgHdrs =
            (isRecord ? packet.data.headers : undefined) ?? natsHeaders();
        if (!addCorrelationHeaders(headers)) return super.serialize(packet);
        return super.serialize({
            ...packet,
            data: new NatsRecordBuilder(
                isRecord ? packet.data.data : packet?.data,
            )
                .setHeaders(headers)
                .build(),
        });
    }
}

/**
 * Connection options shared by every NATS client and server: servers, the
 * token the NATS server requires (NATS_TOKEN) and the correlation id header.
 */
export function natsConnection(): {
    servers: string[];
    token?: string;
    serializer: CorrelationSerializer;
} {
    const token = process.env.NATS_TOKEN;
    return {
        servers: [process.env.NATS_SERVER_URL || "nats://localhost:4222"],
        ...(token ? { token } : {}),
        serializer: new CorrelationSerializer(),
    };
}

/** What connectNatsMicroservice needs from a Nest application. */
interface HybridApplication {
    connectMicroservice(
        options: object,
        hybridOptions: { deferInitialization: boolean },
    ): unknown;
}

/**
 * Adds the NATS microservice to an HTTP application (auth, providers), with the
 * correlation id interceptor on its handlers.
 *
 * A connected microservice registers its handlers immediately, with the
 * interceptors known at that time, so useGlobalInterceptors() afterwards has no
 * effect (Nest warns about it). Its initialization is therefore deferred to
 * startAllMicroservices(), and its lifecycle hooks are marked as done: the HTTP
 * application runs them. inheritAppConfig is not used: it would also apply the
 * HTTP guards (APP_GUARD) to the NATS messages.
 */
export function connectNatsMicroservice(app: HybridApplication): void {
    const microservice = app.connectMicroservice(
        { transport: Transport.NATS, options: natsConnection() },
        { deferInitialization: true },
    ) as Pick<
        NestMicroservice,
        "useGlobalInterceptors" | "setIsInitHookCalled"
    >;
    microservice.useGlobalInterceptors(new RequestIdInterceptor());
    microservice.setIsInitHookCalled(true);
}
