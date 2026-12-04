/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: message.mapper.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Mapper for message

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { ApiProperty } from "@nestjs/swagger";
import { randomUUID } from "crypto";
import { IMessage } from "../interfaces/message.interface.js";

/* The MessageMapper class is a TypeScript class that represents a message with an
ID and a message content. */
export class MessageMapper implements IMessage {
    @ApiProperty({
        description: "Message UUID",
        example: "c0a80121-7ac0-11d1-898c-00c04fd8d5cd",
        type: String,
    })
    public id: string;

    @ApiProperty({
        description: "Message",
        example: "Hello World",
        type: String,
    })
    public message: string;

    /**
     * The constructor function initializes an object with a unique id and a
     * message.
     * @param {string} message - The `message` parameter is a string that
     * represents the message that will be assigned to the `message` property of
     * the object being constructed.
     */
    constructor(message: string) {
        this.id = randomUUID();
        this.message = message;
    }
}
