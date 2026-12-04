/*
SPDX-License-Identifier: MIT
File Name: flows.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Service for flows module
Copyright (c) 2023 Tux Inc.
*/

import { Model } from "mongoose";
import { Flow } from "./schemas/flow.schema.js";
import { InjectModel } from "@nestjs/mongoose";
import { GetFlow } from "./events/GetFlow.event.js";
import { ClientProxy } from "@nestjs/microservices";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { isProviderStepName } from "@tuxify/common";

/** `{{ flow.step.<uuid>.<output> }}`, the reference written by the frontend. */
/* The `FlowsService` class is responsible for managing flows, including creating,
updating, deleting, and executing flows based on user actions. */
@Injectable()
export class FlowsService {
    private readonly logger = new Logger(FlowsService.name);

    /**
     * The constructor function initializes the flowModel and natsClient
     * variables.
     * @param flowModel - The `flowModel` parameter is an instance of the
     * `Model<Flow>` class. It is used to interact with the database and perform
     * CRUD operations on the `Flow` model. It is injected using the
     * `@InjectModel(Flow.name)` decorator, which is provided by the NestJS
     * framework
     * @param {ClientProxy} natsClient - The `natsClient` parameter is an instance
     * of the NATS client, which is used for communication with the NATS messaging
     * system. It is injected using the `@Inject` decorator with the token
     * `"NATS_CLIENT"`.
     */
    constructor(
        @InjectModel(Flow.name) private readonly flowModel: Model<Flow>,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /**
     * The function `getFlows` retrieves flows for a specific user.
     * @param {number} userId - The `userId` parameter is a number that represents
     * the unique identifier of a user.
     * @returns The function `getFlows` is returning a promise that resolves to an
     * array of `Flow` objects.
     */
    async getFlows(userId: number): Promise<Flow[]> {
        this.logger.log(`Getting flows for user ${userId}`);
        return this.flowModel.find({
            userId,
        });
    }

    /**
     * The function creates a flow, logs the creation, subscribes to it if needed,
     * and saves it.
     * @param {Flow} flow - The `flow` parameter is an object that represents the
     * flow to be created. It contains properties such as `name` (the name of the
     * flow) and `userId` (the ID of the user associated with the flow).
     * @returns a Promise that resolves to a Flow object.
     */
    async createFlow(flow: Flow): Promise<Flow> {
        this.logger.log(`Creating flow ${flow.name} for user ${flow.userId}`);
        const createdFlow = new this.flowModel(flow);
        this.subscribeIfNeeded(createdFlow);
        return await createdFlow.save();
    }

    /**
     * The function `getFlow` retrieves a flow document from the flowModel
     * collection based on the provided flow ID and user ID.
     * @param {GetFlow} getFlow - The parameter `getFlow` is of type `GetFlow`,
     * which is an object containing the following properties:
     * @returns a Promise that resolves to a Flow object.
     */
    async getFlow(getFlow: GetFlow): Promise<Flow> {
        this.logger.log(
            `Getting flow ${getFlow.id} for user ${getFlow.userId}`,
        );
        return this.flowModel.findOne({
            _id: getFlow.id,
            userId: getFlow.userId,
        });
    }

    /**
     * The function updates a flow in the database and returns the updated flow.
     * @param {Flow} flow - The `flow` parameter is an object that represents a
     * flow. It contains properties such as `_id` (the unique identifier of the
     * flow) and `userId` (the user ID associated with the flow).
     * @returns a Promise that resolves to a Flow object.
     */
    async updateFlow(flow: Flow): Promise<Flow> {
        this.logger.log(`Updating flow ${flow._id} for user ${flow.userId}`);
        this.subscribeIfNeeded(flow);
        return this.flowModel.findOneAndUpdate(
            {
                _id: flow._id,
                userId: flow.userId,
            },
            { ...flow, updatedAt: new Date() },
            // return the updated flow, not the previous version
            { new: true },
        );
    }

    /**
     * The function deletes a flow from the flow model based on the provided flow
     * ID and user ID.
     * @param {GetFlow} getFlow - The `getFlow` parameter is an object that
     * contains the following properties:
     * @returns The `deleteFlow` function is returning a Promise that resolves to
     * a `Flow` object.
     */
    async deleteFlow(getFlow: GetFlow): Promise<any> {
        this.logger.log(
            `Deleting flow ${getFlow.id} for user ${getFlow.userId}`,
        );
        return this.flowModel.findOneAndDelete({
            _id: getFlow.id,
            userId: getFlow.userId,
        });
    }

    /**
     * The function `subscribeIfNeeded` checks if a flow has any actions, and if
     * so, subscribes to each action by emitting an event with the action name and
     * input values.
     * @param {Flow} flow - The `flow` parameter is an object that represents a
     * flow. It contains various properties such as `data`, `userId`, and `_id`.
     * The `data` property is an array of steps in the flow, where each step has
     * properties like `type`, `name`, and `inputs`. The
     * @returns a Promise that resolves to void (i.e., no value).
     */
    private async subscribeIfNeeded(flow: Flow): Promise<void> {
        try {
            if (!flow.data) return;
            const actions = flow.data.filter((step) => step.type === "action");
            if (actions.length === 0) return;
            for (const action of actions) {
                if (!isProviderStepName(action.name, "action")) {
                    this.logger.warn(
                        `Skipping subscription of flow ${flow._id}: ${action.name} is not a provider action`,
                    );
                    continue;
                }
                try {
                    this.logger.log(`Subscribing to action ${action.name}`);
                    const subscribeActionName = action.name.replace(
                        "action",
                        "subscribe",
                    );
                    const subscribeActionInput = {};
                    for (const input of action.inputs) {
                        subscribeActionInput[input.name] = input.value;
                    }
                    this.natsClient.emit(subscribeActionName, {
                        userId: flow.userId,
                        input: subscribeActionInput,
                    });
                } catch (error) {
                    this.logger.error(
                        `Error subscribing to action ${action.name}: ${error.message}`,
                    );
                }
            }
        } catch (error) {
            this.logger.error(
                `Error subscribing to flow ${flow._id}: ${error.message}`,
            );
        }
    }

    /**
     * The function `findFlowsForUserAction` finds flows for a given user and
     * action name.
     * @param {number} userId - The userId parameter is a number that represents
     * the unique identifier of a user.
     * @param {string} actionName - The `actionName` parameter is a string that
     * represents the name of the action for which you want to find flows.
     * @returns a Promise that resolves to an array of Flow objects.
     */
    async findFlowsForUserAction(
        userId: number,
        actionName: string,
    ): Promise<Flow[]> {
        this.logger.log(
            `Finding flows for user ${userId} and action ${actionName}`,
        );
        return this.flowModel
            .find({
                userId,
                enabled: true,
                data: {
                    $elemMatch: {
                        name: actionName,
                    },
                },
            })
            .lean();
    }

    /** Deletes every flow of a user (account deleted). */
    async deleteUserFlows(userId: number): Promise<number> {
        const { deletedCount } = await this.flowModel.deleteMany({ userId });
        this.logger.log(`Deleted ${deletedCount} flow(s) of user ${userId}`);
        return deletedCount;
    }
}
