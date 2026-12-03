/*
SPDX-License-Identifier: MIT
File Name: flows.controller.spec.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Test for flows controller file
Copyright (c) 2023 Tux Inc.
*/

import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Inject,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
    Req,
    UseGuards,
} from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    FLOW_EVENTS_PUBLISHER,
    type FlowBody,
    FlowBodySchema,
    type FlowTriggerPublisher,
    isProviderStepName,
} from "@tuxify/common";
import { AuthGuard } from "../guards/auth.guard.js";
import { ZodValidationPipe } from "../zod-validation.pipe.js";

/** Flow ids are UUIDs (see the flows service schema). */
const FlowId = () => Param("id", new ParseUUIDPipe());

@Controller("flows")
@UseGuards(AuthGuard)
export class FlowsController {
    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
        @Inject(FLOW_EVENTS_PUBLISHER)
        private readonly flowEvents: FlowTriggerPublisher,
    ) {}

    @Get()
    async getFlows(@Req() req: any): Promise<any> {
        return this.natsClient.send("flows.get", req.user);
    }

    @Post()
    async createFlow(
        @Req() req: any,
        @Body(new ZodValidationPipe(FlowBodySchema)) flow: FlowBody,
    ): Promise<any> {
        return this.natsClient.send("flow.create", {
            ...flow,
            userId: req.user,
        });
    }

    @Get(":id")
    async getFlow(@FlowId() id: string, @Req() req: any): Promise<any> {
        return this.natsClient.send("flow.get", { id, userId: req.user });
    }

    @Put(":id")
    async updateFlow(
        @FlowId() id: string,
        @Req() req: any,
        @Body(new ZodValidationPipe(FlowBodySchema)) flow: FlowBody,
    ): Promise<any> {
        return this.natsClient.send("flow.update", {
            ...flow,
            _id: id,
            userId: req.user,
        });
    }

    @Delete(":id")
    async deleteFlow(@FlowId() id: string, @Req() req: any): Promise<any> {
        return this.natsClient.send("flow.delete", { id, userId: req.user });
    }

    /**
     * Manually triggers the flows of the current user that start with this
     * action. The trigger is stored in JetStream and the flows run in the
     * background: 202 once it is stored.
     */
    @Post("actions/:actionName")
    @HttpCode(HttpStatus.ACCEPTED)
    async triggerAction(
        @Param("actionName") actionName: string,
        @Req() req: any,
        @Body() data: Record<string, unknown>,
    ): Promise<{ queued: true }> {
        if (!isProviderStepName(actionName, "action")) {
            throw new BadRequestException("Unknown action");
        }
        await this.flowEvents.publishTrigger({
            userId: req.user,
            actionName,
            data,
        });
        return { queued: true };
    }
}
