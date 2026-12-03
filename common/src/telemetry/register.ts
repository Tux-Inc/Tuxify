// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/**
 * Entry point of OpenTelemetry, loaded before the service:
 *
 *   NODE_OPTIONS="--import @tuxify/common/telemetry"
 *
 * It does nothing unless OTEL_EXPORTER_OTLP_ENDPOINT is set, and only in a
 * service process (dist/main.js): NODE_OPTIONS also reaches pnpm and the
 * Nest CLI in development. Loaded with --import so that the ES modules of
 * the service can be instrumented (import-in-the-middle hook).
 */
import { register } from "node:module";

const entry = process.argv[1] ?? "";
const isService = /[\\/]dist[\\/]main(\.js)?$/.test(entry);
const enabled =
    Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT) &&
    process.env.OTEL_SDK_DISABLED !== "true";

if (enabled && isService) {
    register("@opentelemetry/instrumentation/hook.mjs", import.meta.url);
    const { startTelemetry } = await import("./sdk.js");
    startTelemetry();
}
