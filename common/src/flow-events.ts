// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import {
    jetstream,
    jetstreamManager,
    type JetStreamManager,
    type StreamConfig,
    StorageType,
} from "@nats-io/jetstream";
import { headers, nanos, type MsgHdrs } from "@nats-io/transport-node";
import { REQUEST_ID_HEADER, currentRequestId } from "./correlation.js";
import { jetStreamConnection } from "./jetstream.js";

/**
 * Durable flow execution on NATS JetStream.
 *
 * - FLOW_EVENTS keeps the triggers (a new email, a webhook...) until the flows
 *   service has handled them, even if it was down when they arrived.
 * - FLOW_RUNS holds one message per step to run: each step is acknowledged on
 *   its own and retried on failure; runs that keep failing end up on the dead
 *   letter subject.
 */

export const FLOW_EVENTS_STREAM = "FLOW_EVENTS";
export const FLOW_TRIGGER_SUBJECT = "events.flows.trigger";
export const FLOW_RUNS_STREAM = "FLOW_RUNS";
export const FLOW_STEP_SUBJECT = "runs.flows.step";
export const FLOW_DEAD_SUBJECT = "runs.flows.dead";

/** Injection token of the FlowEventsPublisher. */
export const FLOW_EVENTS_PUBLISHER = "FLOW_EVENTS_PUBLISHER";

/** Messages are kept a week: enough to replay or inspect a failed run. */
const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
/** A message published twice with the same id within this window is stored once. */
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

/** A provider action happened for a user: run the flows that start with it. */
export interface FlowTrigger {
    userId: number;
    /** Provider action, e.g. provider.google.action.gmail.receive */
    actionName: string;
    /** Output of the action, available to the next steps of the flow. */
    data: unknown;
}

/** What the trigger producers need (implemented by FlowEventsPublisher). */
export interface FlowTriggerPublisher {
    publishTrigger(trigger: FlowTrigger, dedupId?: string): Promise<void>;
}

const STREAMS: Pick<StreamConfig, "name" | "subjects">[] = [
    { name: FLOW_EVENTS_STREAM, subjects: [FLOW_TRIGGER_SUBJECT] },
    { name: FLOW_RUNS_STREAM, subjects: ["runs.flows.>"] },
];

/** Creates the two streams, or brings their settings up to date. */
export async function ensureFlowStreams(jsm: JetStreamManager): Promise<void> {
    for (const { name, subjects } of STREAMS) {
        const settings = {
            subjects,
            max_age: nanos(RETENTION_MS),
            duplicate_window: nanos(DUPLICATE_WINDOW_MS),
        };
        const exists = await jsm.streams.info(name).then(
            () => true,
            () => false,
        );
        if (exists) {
            await jsm.streams.update(name, settings);
        } else {
            await jsm.streams.add({
                name,
                storage: StorageType.File,
                ...settings,
            });
        }
    }
}

/** Headers of a JetStream message: the id of the current request, if any. */
export function correlationHeaders(): MsgHdrs | undefined {
    const requestId = currentRequestId();
    if (!requestId) return undefined;
    const result = headers();
    result.set(REQUEST_ID_HEADER, requestId);
    return result;
}

/**
 * Publishes flow triggers to JetStream. The publication is acknowledged by
 * the server once stored: a trigger is no longer lost if the flows service
 * is down.
 */
export class FlowEventsPublisher implements FlowTriggerPublisher {
    private ready?: Promise<void>;

    private ensureStreams(): Promise<void> {
        this.ready ??= jetStreamConnection()
            .then((nc) => jetstreamManager(nc))
            .then(ensureFlowStreams)
            .catch((error: unknown) => {
                this.ready = undefined; // retry on the next call
                throw error;
            });
        return this.ready;
    }

    /**
     * Stores a trigger. `dedupId` identifies the event at its source (e.g. the
     * id of the new email): the same event published twice within two minutes
     * runs the flows only once.
     */
    async publishTrigger(
        trigger: FlowTrigger,
        dedupId?: string,
    ): Promise<void> {
        await this.ensureStreams();
        const js = jetstream(await jetStreamConnection());
        await js.publish(FLOW_TRIGGER_SUBJECT, JSON.stringify(trigger), {
            headers: correlationHeaders(),
            ...(dedupId ? { msgID: dedupId } : {}),
        });
    }
}
