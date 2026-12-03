// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { ClientProxy } from "@nestjs/microservices";
import { Model } from "mongoose";
import { lastValueFrom, timeout } from "rxjs";
import { isProviderStepName, resolvedInputIssues } from "@tuxify/common";
import { Flow } from "../schemas/flow.schema.js";
import {
    type FlowRunMessage,
    PermanentStepError,
    nextStep,
    resolveStepInputs,
} from "./flow-run.js";

/** A reaction that does not answer within this delay is retried later. */
export const REACTION_TIMEOUT_MS = 30_000;

/** Runs one step of a flow run (see FlowRunsService for the delivery). */
@Injectable()
export class FlowRunner {
    private readonly logger = new Logger(FlowRunner.name);

    constructor(
        @InjectModel(Flow.name) private readonly flowModel: Model<Flow>,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /**
     * Runs the current step and returns the message of the next one, or null
     * when the run is over (lastRun is then recorded). Throws
     * PermanentStepError when the flow cannot succeed as it is, any other
     * error when the step may succeed later.
     */
    async runStep(run: FlowRunMessage): Promise<FlowRunMessage | null> {
        if (run.index >= run.steps.length) {
            await this.recordRun(run);
            return null;
        }
        const step = run.steps[run.index];
        // The step name is used as a NATS subject: never let it reach an internal one.
        if (!isProviderStepName(step.name, "reaction")) {
            throw new PermanentStepError(
                `${step.name} is not a provider reaction`,
            );
        }
        const input = resolveStepInputs(run.results, step.inputs);
        // checked against the manifest once the references are resolved
        const issues = resolvedInputIssues(step.name, input);
        if (issues.length > 0) throw new PermanentStepError(issues.join("; "));
        this.logger.log(
            `Run ${run.runId}: step ${step.uuid} (${step.name}) of flow ${run.flowId}`,
        );
        const output = await lastValueFrom(
            this.natsClient
                .send<unknown>(step.name, { userId: run.userId, input })
                .pipe(timeout(REACTION_TIMEOUT_MS)),
        );
        const next = nextStep(run, output);
        if (next.index >= next.steps.length) {
            await this.recordRun(run);
            return null;
        }
        return next;
    }

    private async recordRun(run: FlowRunMessage): Promise<void> {
        await this.flowModel.updateOne(
            { _id: run.flowId, userId: run.userId },
            { $set: { lastRun: new Date() } },
        );
        this.logger.log(`Run ${run.runId}: flow ${run.flowId} done`);
    }
}
