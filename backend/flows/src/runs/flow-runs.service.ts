// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnApplicationShutdown,
} from "@nestjs/common";
import {
    AckPolicy,
    type ConsumerMessages,
    type JetStreamClient,
    type JetStreamManager,
    type JsMsg,
    jetstream,
    jetstreamManager,
} from "@nats-io/jetstream";
import { nanos } from "@nats-io/transport-node";
import { type Span, SpanKind, SpanStatusCode, trace } from "@opentelemetry/api";
import { flowMetrics } from "./flow-metrics.js";
import {
    FLOW_DEAD_SUBJECT,
    FLOW_EVENTS_STREAM,
    FLOW_RUNS_STREAM,
    FLOW_STEP_SUBJECT,
    FLOW_TRIGGER_SUBJECT,
    type FlowTrigger,
    REQUEST_ID_HEADER,
    closeJetStreamConnection,
    correlationHeaders,
    ensureFlowStreams,
    extractTraceContext,
    tracer,
    jetStreamConnection,
    requestIdFrom,
    runWithRequestId,
} from "@tuxify/common";
import { FlowsService } from "../flows.service.js";
import { FlowRunner, REACTION_TIMEOUT_MS } from "./flow-runner.service.js";
import {
    type FlowRunMessage,
    MAX_DELIVERIES,
    PermanentStepError,
    retryDelay,
    startRuns,
    stepMessageId,
} from "./flow-run.js";

const TRIGGERS_CONSUMER = "flows-triggers";
const STEPS_CONSUMER = "flows-steps";
/** Messages handled at the same time (a slow provider does not block the rest). */
const CONCURRENCY = 8;
/** Delay before trying to reach JetStream again at startup. */
const RECONNECT_DELAY_MS = 5_000;

/** What ends up on the dead letter subject (kept with the stream, 7 days). */
export interface DeadLetter {
    kind: "trigger" | "step";
    reason: string;
    deliveries: number;
    failedAt: string;
    message: unknown;
}

/**
 * Durable execution of the flows on JetStream:
 * - a trigger (FLOW_EVENTS) becomes one run per matching flow, whose first
 *   step is published to FLOW_RUNS;
 * - each step message runs one reaction, then publishes the next step;
 * - a message is acknowledged only once handled: a crash or a failure gets it
 *   delivered again (retries after 5 s, 30 s, 2 min, 10 min), then it goes to
 *   runs.flows.dead. Errors that cannot go away (invalid flow) go there at once.
 */
@Injectable()
export class FlowRunsService
    implements OnApplicationBootstrap, OnApplicationShutdown
{
    private readonly logger = new Logger(FlowRunsService.name);
    private js?: JetStreamClient;
    private readonly consumers: ConsumerMessages[] = [];
    private readonly inFlight = new Set<Promise<void>>();
    private stopped = false;
    private retryTimer?: NodeJS.Timeout;

    constructor(
        private readonly flowsService: FlowsService,
        private readonly runner: FlowRunner,
    ) {}

    onApplicationBootstrap(): void {
        void this.start();
    }

    async onApplicationShutdown(): Promise<void> {
        this.stopped = true;
        clearTimeout(this.retryTimer);
        for (const messages of this.consumers) messages.stop();
        await Promise.allSettled(this.inFlight);
        await closeJetStreamConnection();
    }

    /** Connects to JetStream and consumes; tries again while it is not ready. */
    private async start(): Promise<void> {
        try {
            const nc = await jetStreamConnection();
            const jsm = await jetstreamManager(nc);
            await ensureFlowStreams(jsm);
            await this.ensureConsumer(
                jsm,
                FLOW_EVENTS_STREAM,
                TRIGGERS_CONSUMER,
                FLOW_TRIGGER_SUBJECT,
            );
            await this.ensureConsumer(
                jsm,
                FLOW_RUNS_STREAM,
                STEPS_CONSUMER,
                FLOW_STEP_SUBJECT,
            );
            this.js = jetstream(nc);
            void this.consume(FLOW_EVENTS_STREAM, TRIGGERS_CONSUMER, (msg) =>
                this.handleTrigger(msg),
            );
            void this.consume(FLOW_RUNS_STREAM, STEPS_CONSUMER, (msg) =>
                this.handleStep(msg),
            );
            this.logger.log(
                "Consuming the flow triggers and steps (JetStream)",
            );
        } catch (error) {
            if (this.stopped) return;
            this.logger.warn(
                `JetStream not ready (${error?.message ?? error}), retrying in ${RECONNECT_DELAY_MS / 1000} s`,
            );
            this.retryTimer = setTimeout(
                () => void this.start(),
                RECONNECT_DELAY_MS,
            );
        }
    }

    private async ensureConsumer(
        jsm: JetStreamManager,
        stream: string,
        name: string,
        subject: string,
    ): Promise<void> {
        const config = {
            filter_subject: subject,
            ack_policy: AckPolicy.Explicit,
            // longer than a reaction may take: no redelivery while it runs
            ack_wait: nanos(REACTION_TIMEOUT_MS * 4),
            max_deliver: MAX_DELIVERIES,
        };
        const exists = await jsm.consumers.info(stream, name).then(
            () => true,
            () => false,
        );
        if (exists) {
            await jsm.consumers.update(stream, name, config);
        } else {
            await jsm.consumers.add(stream, { durable_name: name, ...config });
        }
    }

    private async consume(
        stream: string,
        name: string,
        handle: (msg: JsMsg) => Promise<void>,
    ): Promise<void> {
        const consumer = await this.js.consumers.get(stream, name);
        const messages = await consumer.consume({ max_messages: CONCURRENCY });
        this.consumers.push(messages);
        for await (const msg of messages) {
            while (this.inFlight.size >= CONCURRENCY) {
                await Promise.race(this.inFlight);
            }
            const requestId = requestIdFrom(
                msg.headers?.get(REQUEST_ID_HEADER),
            );
            const task = runWithRequestId(requestId, () => handle(msg)).finally(
                () => this.inFlight.delete(task),
            );
            this.inFlight.add(task);
        }
    }

    /** A trigger: starts one run per flow of the user that begins with it. */
    async handleTrigger(msg: JsMsg): Promise<void> {
        return this.traced(msg, "flow trigger", async (span) => {
            try {
                const trigger = msg.json<FlowTrigger>();
                if (
                    !Number.isInteger(trigger?.userId) ||
                    typeof trigger?.actionName !== "string"
                ) {
                    throw new PermanentStepError("Malformed trigger");
                }
                span.setAttribute("tuxify.flow.action", trigger.actionName);
                flowMetrics.trigger(trigger.actionName);
                const flows = await this.flowsService.findFlowsForUserAction(
                    trigger.userId,
                    trigger.actionName,
                );
                this.logger.log(
                    `Trigger ${trigger.actionName} of user ${trigger.userId}: ${flows.length} flow(s)`,
                );
                const runs = startRuns(
                    flows,
                    trigger,
                    `t${msg.info.streamSequence}`,
                );
                for (const run of runs) await this.publishStep(run);
                msg.ack();
            } catch (error) {
                await this.fail(msg, "trigger", error);
            }
        });
    }

    /** A step of a run: runs it, then publishes the next one. */
    async handleStep(msg: JsMsg): Promise<void> {
        return this.traced(msg, "flow step", async (span) => {
            try {
                const run = msg.json<FlowRunMessage>();
                if (!run?.runId || !Array.isArray(run.steps)) {
                    throw new PermanentStepError("Malformed step message");
                }
                const stepName = run.steps[run.index]?.name;
                span.setAttributes({
                    "tuxify.flow.id": run.flowId,
                    "tuxify.run.id": run.runId,
                    "tuxify.step.index": run.index,
                    ...(stepName ? { "tuxify.step.name": stepName } : {}),
                });
                if (stepName) span.updateName(`flow step ${stepName}`);
                const started = performance.now();
                const next = await this.runner.runStep(run);
                if (stepName) {
                    flowMetrics.step(
                        stepName,
                        "ok",
                        performance.now() - started,
                    );
                }
                if (next) await this.publishStep(next);
                else flowMetrics.run("done");
                msg.ack();
            } catch (error) {
                await this.fail(msg, "step", error);
            }
        });
    }

    /**
     * Runs the handling of a message in a span that continues the trace of
     * the message (headers), e.g. the request that triggered the flow.
     */
    private traced(
        msg: JsMsg,
        name: string,
        handle: (span: Span) => Promise<void>,
    ): Promise<void> {
        return tracer().startActiveSpan(
            name,
            {
                kind: SpanKind.CONSUMER,
                attributes: {
                    "messaging.system": "nats",
                    ...(msg.subject
                        ? { "messaging.destination.name": msg.subject }
                        : {}),
                },
            },
            extractTraceContext(msg.headers),
            async (span) => {
                try {
                    await handle(span);
                } finally {
                    span.end();
                }
            },
        );
    }

    /** The id deduplicates a step published again after a redelivery. */
    private async publishStep(run: FlowRunMessage): Promise<void> {
        await this.js.publish(FLOW_STEP_SUBJECT, JSON.stringify(run), {
            msgID: stepMessageId(run),
            headers: correlationHeaders(),
        });
    }

    /** Retries later, or moves the message to the dead letter subject. */
    private async fail(
        msg: JsMsg,
        kind: DeadLetter["kind"],
        error: unknown,
    ): Promise<void> {
        const reason = describeError(error);
        const deliveries = msg.info.deliveryCount;
        const span = trace.getActiveSpan();
        span?.recordException(error as Error);
        span?.setStatus({ code: SpanStatusCode.ERROR, message: reason });
        const failedStep =
            kind === "step" ? stepNameOf(safeJson(msg)) : undefined;
        const delay =
            error instanceof PermanentStepError ? null : retryDelay(deliveries);
        if (delay !== null) {
            this.logger.warn(
                `${kind} failed (attempt ${deliveries}/${MAX_DELIVERIES}): ${reason}; retrying in ${delay / 1000} s`,
            );
            if (kind === "step") flowMetrics.step(failedStep, "retry");
            msg.nak(delay);
            return;
        }
        this.logger.error(
            `${kind} abandoned after ${deliveries} attempt(s): ${reason}`,
        );
        if (kind === "step") {
            flowMetrics.step(failedStep, "dead");
            flowMetrics.run("dead");
        }
        const deadLetter: DeadLetter = {
            kind,
            reason,
            deliveries,
            failedAt: new Date().toISOString(),
            message: safeJson(msg),
        };
        try {
            await this.js.publish(
                FLOW_DEAD_SUBJECT,
                JSON.stringify(deadLetter),
                {
                    headers: correlationHeaders(),
                },
            );
        } catch (publishError) {
            this.logger.error(
                `Could not store the dead letter: ${publishError?.message ?? publishError}`,
            );
        }
        msg.term(reason);
    }
}

/**
 * Readable reason of a failure. A reaction that fails over NATS rejects with
 * the error object sent by the provider ({ status, message }), not an Error.
 */
export function describeError(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (error && typeof error === "object") {
        const message = (error as { message?: unknown }).message;
        if (typeof message === "string") return message;
        try {
            return JSON.stringify(error);
        } catch {
            // circular: fall through
        }
    }
    return String(error);
}

function stepNameOf(message: unknown): string | undefined {
    const run = message as Partial<FlowRunMessage> | undefined;
    return run?.steps?.[run.index ?? -1]?.name;
}

function safeJson(msg: JsMsg): unknown {
    try {
        return msg.json();
    } catch {
        return msg.string();
    }
}
