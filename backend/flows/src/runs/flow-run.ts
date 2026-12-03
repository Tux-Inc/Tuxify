// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { FlowTrigger } from "@tuxify/common";

/**
 * A run of a flow, step by step: one message of the FLOW_RUNS stream per
 * step. It carries a copy of the steps (a flow edited during a run does not
 * change it) and the outputs of the steps already done.
 */

export interface FlowStep {
    uuid: string;
    type: "action" | "reaction";
    name: string;
    inputs?: { name: string; value?: unknown }[];
}

export interface FlowRunMessage {
    /** Same for every step of the run (also used to deduplicate them). */
    runId: string;
    flowId: string;
    userId: number;
    steps: FlowStep[];
    /** Index of the step to run (steps.length: the run is over). */
    index: number;
    /** Outputs by step uuid. */
    results: Record<string, unknown>;
}

/** The flow can never succeed as it is: no retry. */
export class PermanentStepError extends Error {}

const STEP_OUTPUT_REFERENCE = /^\{\{\s*flow\.step\.([\w-]+)\.(\w+)\s*\}\}$/;

/** First reaction from `from` on (the actions are the triggers of the flow). */
export function nextReactionIndex(steps: FlowStep[], from: number): number {
    let index = from;
    while (index < steps.length && steps[index].type === "action") index++;
    return index;
}

/**
 * Runs to start for a trigger, one per flow. The action steps that match the
 * trigger get its output; `triggerId` makes the run ids stable when the
 * trigger is delivered again.
 */
export function startRuns(
    flows: { _id?: string; userId?: number; data?: unknown }[],
    trigger: FlowTrigger,
    triggerId: string,
): FlowRunMessage[] {
    return flows.map((flow) => {
        const steps = (Array.isArray(flow.data) ? flow.data : []) as FlowStep[];
        const results: Record<string, unknown> = {};
        for (const step of steps) {
            if (step.type === "action" && step.name === trigger.actionName) {
                results[step.uuid] = trigger.data;
            }
        }
        return {
            runId: `${triggerId}.${flow._id}`,
            flowId: String(flow._id),
            userId: flow.userId ?? trigger.userId,
            steps,
            index: nextReactionIndex(steps, 0),
            results,
        };
    });
}

/**
 * Inputs of a step: a value of the form {{flow.step.<uuid>.<output>}} is
 * replaced by that output of a previous step; anything else is kept as is.
 */
export function resolveStepInputs(
    results: Record<string, unknown>,
    inputs: FlowStep["inputs"] = [],
): Record<string, unknown> {
    const resolved: Record<string, unknown> = {};
    for (const input of inputs) {
        const reference =
            typeof input.value === "string"
                ? STEP_OUTPUT_REFERENCE.exec(input.value.trim())
                : null;
        if (!reference) {
            resolved[input.name] = input.value;
            continue;
        }
        const [, stepUuid, outputName] = reference;
        const value = (results[stepUuid] as Record<string, unknown>)?.[
            outputName
        ];
        if (value === undefined) {
            throw new PermanentStepError(
                `Missing required input ${input.name}: no output ${outputName} for step ${stepUuid}`,
            );
        }
        resolved[input.name] = value;
    }
    return resolved;
}

/** Message of the next step, after `output` for the current one. */
export function nextStep(run: FlowRunMessage, output: unknown): FlowRunMessage {
    const step = run.steps[run.index];
    return {
        ...run,
        results: { ...run.results, [step.uuid]: output },
        index: nextReactionIndex(run.steps, run.index + 1),
    };
}

/** Deduplication id of a step message (stream FLOW_RUNS). */
export function stepMessageId(run: FlowRunMessage): string {
    return `${run.runId}.${run.index}`;
}

/** Delay before running a failed step again, by delivery number (1-based). */
export const RETRY_DELAYS_MS = [5_000, 30_000, 120_000, 600_000];
/** Deliveries of a message before it goes to the dead letter subject. */
export const MAX_DELIVERIES = RETRY_DELAYS_MS.length + 1;

/** Delay before the next attempt, or null when there is none left. */
export function retryDelay(deliveryCount: number): number | null {
    return deliveryCount < MAX_DELIVERIES
        ? RETRY_DELAYS_MS[deliveryCount - 1]
        : null;
}
