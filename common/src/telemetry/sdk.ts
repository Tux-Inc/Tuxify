// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { ExpressInstrumentation } from "@opentelemetry/instrumentation-express";
import { UndiciInstrumentation } from "@opentelemetry/instrumentation-undici";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { MongooseInstrumentation } from "@opentelemetry/instrumentation-mongoose";
import { NestInstrumentation } from "@opentelemetry/instrumentation-nestjs-core";

/** Probes of Kubernetes and Docker: not worth a trace each. */
const IGNORED_PATHS = new Set(["/health", "/api/health", "/api/auth/health"]);

/**
 * Name of the service in the traces: OTEL_SERVICE_NAME, or the package of
 * the working directory (@tuxify/flows -> flows).
 */
export function serviceName(cwd = process.cwd()): string {
    if (process.env.OTEL_SERVICE_NAME) return process.env.OTEL_SERVICE_NAME;
    try {
        const { name } = JSON.parse(
            readFileSync(join(cwd, "package.json"), "utf8"),
        ) as { name?: string };
        return name?.replace(/^@tuxify\//, "") || "tuxify";
    } catch {
        return "tuxify";
    }
}

/**
 * Starts OpenTelemetry: traces and metrics sent over OTLP/HTTP to
 * OTEL_EXPORTER_OTLP_ENDPOINT (standard OTEL_* variables apply), with the
 * instrumentations of the libraries the services use.
 */
export function startTelemetry(): NodeSDK {
    const sdk = new NodeSDK({
        serviceName: serviceName(),
        traceExporter: new OTLPTraceExporter(),
        metricReaders: [
            new PeriodicExportingMetricReader({
                exporter: new OTLPMetricExporter(),
                exportIntervalMillis: 30_000,
            }),
        ],
        instrumentations: [
            new HttpInstrumentation({
                ignoreIncomingRequestHook: (request) =>
                    IGNORED_PATHS.has((request.url ?? "").split("?")[0]),
            }),
            new ExpressInstrumentation(),
            new UndiciInstrumentation(),
            new PgInstrumentation(),
            new MongooseInstrumentation(),
            new NestInstrumentation(),
        ],
    });
    sdk.start();
    // send what is buffered before the process stops (a listener replaces
    // Node's default exit on SIGTERM: exit explicitly)
    process.once("SIGTERM", () => {
        void sdk.shutdown().finally(() => process.exit(0));
    });
    return sdk;
}
