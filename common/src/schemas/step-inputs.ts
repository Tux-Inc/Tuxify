// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { declaredStep } from "../providers-registry.js";

/** What a flow step carries: its subject and the values of its inputs. */
export interface StepWithInputs {
    name: string;
    inputs?: readonly { name: string; value?: unknown }[];
}

const isBlank = (value: unknown): boolean =>
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "");

/**
 * Problems of the inputs of a step, checked against the provider manifest:
 * an input the step does not declare is always a problem; a required input
 * without value only when `requireValues` (enabled flow, or run time).
 * Assumes the step itself is declared (see isProviderStepName).
 */
export function stepInputIssues(
    step: StepWithInputs,
    { requireValues }: { requireValues: boolean },
): string[] {
    const declaration = declaredStep(step.name);
    if (!declaration) return [`${step.name} is not declared by a provider`];
    const declared = new Set(declaration.inputs.map((input) => input.name));
    const given = new Map(
        (step.inputs ?? []).map((input) => [input.name, input.value] as const),
    );
    const issues: string[] = [];
    for (const name of given.keys()) {
        if (!declared.has(name)) {
            issues.push(`${step.name} has no input named ${name}`);
        }
    }
    if (requireValues) {
        for (const input of declaration.inputs) {
            if (input.required && isBlank(given.get(input.name))) {
                issues.push(
                    `${step.name}: the input ${input.name} is required`,
                );
            }
        }
    }
    return issues;
}

/** Problems of resolved inputs (run time): same rules, values required. */
export function resolvedInputIssues(
    stepName: string,
    inputs: Record<string, unknown>,
): string[] {
    return stepInputIssues(
        {
            name: stepName,
            inputs: Object.entries(inputs).map(([name, value]) => ({
                name,
                value,
            })),
        },
        { requireValues: true },
    );
}
