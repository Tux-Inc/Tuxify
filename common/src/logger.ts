// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { activeTraceIds } from "./telemetry/propagation.js";
import { ConsoleLogger, type LogLevel } from "@nestjs/common";
import { currentRequestId } from "./correlation.js";

const LEVELS: LogLevel[] = [
    "fatal",
    "error",
    "warn",
    "log",
    "debug",
    "verbose",
];
const ALIASES: Record<string, LogLevel> = { info: "log", trace: "verbose" };

/**
 * LOG_LEVEL: fatal, error, warn, log (or info, the default), debug, verbose
 * (or trace). Each level includes the ones before it.
 */
export function logLevels(level = process.env.LOG_LEVEL): LogLevel[] {
    const name = (level || "log").trim().toLowerCase();
    const index = LEVELS.indexOf(ALIASES[name] ?? (name as LogLevel));
    return LEVELS.slice(0, (index === -1 ? LEVELS.indexOf("log") : index) + 1);
}

/** LOG_FORMAT: json (default in production) or text (default otherwise). */
export function jsonLogs(
    format = process.env.LOG_FORMAT,
    nodeEnv = process.env.NODE_ENV,
): boolean {
    if (format) return format.trim().toLowerCase() === "json";
    return nodeEnv === "production";
}

/**
 * Logger of every service: one JSON object per line in production (level,
 * timestamp, context, message, plus the service and the request id), readable
 * text in development, prefixed with the service name.
 */
export class ServiceLogger extends ConsoleLogger {
    constructor(private readonly service: string) {
        super({ json: jsonLogs(), logLevels: logLevels(), prefix: service });
    }

    protected getJsonLogObject(
        message: unknown,
        options: Parameters<ConsoleLogger["getJsonLogObject"]>[1],
    ): ReturnType<ConsoleLogger["getJsonLogObject"]> & {
        service: string;
        requestId?: string;
        traceId?: string;
        spanId?: string;
    } {
        const requestId = currentRequestId();
        return {
            ...super.getJsonLogObject(message, options),
            service: this.service,
            ...(requestId ? { requestId } : {}),
            // links the line to its trace (OpenTelemetry), when tracing is on
            ...activeTraceIds(),
        };
    }

    protected formatContext(context: string): string {
        const requestId = currentRequestId();
        return super.formatContext(
            requestId ? `${context}] [${requestId}` : context,
        );
    }
}
