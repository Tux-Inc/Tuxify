// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { metrics } from "@opentelemetry/api";

/**
 * Business metrics of the flow engine (OpenTelemetry; no-op when telemetry
 * is off): triggers received, steps run by provider and outcome, step
 * duration, runs finished or abandoned.
 */
const meter = metrics.getMeter("tuxify-flows");

const triggers = meter.createCounter("tuxify.flow.triggers", {
    description: "Triggers received, by action",
});
const steps = meter.createCounter("tuxify.flow.steps", {
    description: "Steps run, by provider and outcome (ok, retry, dead)",
});
const stepDuration = meter.createHistogram("tuxify.flow.step.duration", {
    description: "Duration of a step (its reaction), by provider",
    unit: "ms",
});
const runs = meter.createCounter("tuxify.flow.runs", {
    description: "Runs finished, by outcome (done, dead)",
});

/** Provider of a step subject: provider.<name>.reaction... */
export function providerOf(stepName: string | undefined): string {
    return stepName?.split(".")[1] ?? "unknown";
}

export const flowMetrics = {
    trigger(action: string): void {
        triggers.add(1, { action });
    },
    step(
        stepName: string | undefined,
        outcome: "ok" | "retry" | "dead",
        durationMs?: number,
    ): void {
        const provider = providerOf(stepName);
        steps.add(1, { provider, outcome });
        if (durationMs !== undefined) {
            stepDuration.record(durationMs, { provider, outcome });
        }
    },
    run(outcome: "done" | "dead"): void {
        runs.add(1, { outcome });
    },
};
