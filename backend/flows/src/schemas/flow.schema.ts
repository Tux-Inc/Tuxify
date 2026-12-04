/*
SPDX-License-Identifier: MIT
File Name: flow.schema.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Schema for flow model in database
Copyright (c) 2023 Tux Inc.
*/

import { v4 as uuidv4 } from "uuid";
import { HydratedDocument } from "mongoose";
import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

export type FlowDocument = HydratedDocument<Flow>;

/* The Flow class is a TypeScript schema with various properties for representing
a flow object. */
@Schema()
export class Flow {
    @Prop({
        type: String,
        default: function genUUID() {
            return uuidv4();
        },
    })
    _id?: string;
    @Prop({ required: true })
    name: string;
    @Prop({ default: "" })
    description?: string;
    @Prop({ default: [], type: Array })
    data: any;
    @Prop({ required: true })
    userId?: number;
    @Prop({ default: false })
    enabled?: boolean;
    @Prop({ default: false })
    isValid?: boolean;
    @Prop({ required: false })
    lastRun?: Date;
    @Prop({ default: Date.now })
    createdAt?: Date;
    @Prop({ default: Date.now })
    updatedAt?: Date;
}

/* `export const FlowSchema = SchemaFactory.createForClass(Flow);` is creating a
Mongoose schema for the Flow class. */
export const FlowSchema = SchemaFactory.createForClass(Flow);

// Every trigger looks up the enabled flows of a user starting with an action, and
// the flow list is read by user: without indexes, both scanned the collection.
FlowSchema.index({ userId: 1 });
FlowSchema.index({ userId: 1, enabled: 1, "data.name": 1 });
