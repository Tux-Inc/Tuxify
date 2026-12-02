/*
SPDX-License-Identifier: MIT
File Name: reactions.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: ReactionsController for ReactionsController logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Controller, Inject } from "@nestjs/common";
import { GmailService } from "../gmail/gmail.service.js";
import { ActionReaction, CommonReactionInput } from "@tuxify/common";
import { CalendarService } from "../calendar/calendar.service.js";
import { AddEventInput } from "../calendar/dtos/add-event-input.dto.js";
import { SendEmailInput } from "../gmail/dtos/send-email-input.dto.js";
import { ClientProxy, MessagePattern, Payload } from "@nestjs/microservices";

/** Reactions of the google provider, published in its catalog (see google.controller). */
export const GOOGLE_REACTIONS: ActionReaction[] = [
    {
        name: "provider.google.reaction.gmail.send",
        type: "reaction",
        title: "Send an email",
        description: "Send a new email from your Gmail account",
        inputs: [
            {
                name: "from",
                title: "From",
                placeholder: "john.doe@example.com",
                required: true,
            },
            {
                name: "to",
                title: "To",
                placeholder: "john.doe@example.com",
                required: true,
            },
            {
                name: "subject",
                title: "Subject",
                placeholder: "Example subject",
                required: true,
            },
            {
                name: "body",
                title: "Body",
                placeholder: "Example email body...",
                required: true,
            },
        ],
        outputs: [],
    },
    {
        name: "provider.google.reaction.calendar.event.add",
        type: "reaction",
        title: "Add an event",
        description: "Add an event to your Google Calendar",
        inputs: [
            {
                name: "calendarId",
                title: "Calendar ID",
                placeholder: "primary",
                required: true,
            },
            {
                name: "summary",
                title: "Summary",
                placeholder: "Example summary",
                required: true,
            },
            {
                name: "description",
                title: "Description",
                placeholder: "Example description...",
                required: true,
            },
            {
                name: "start",
                title: "Start",
                placeholder: "2021-01-01T00:00:00-00:00",
                required: true,
            },
            {
                name: "end",
                title: "End",
                placeholder: "2021-01-01T00:00:00-00:00",
                required: true,
            },
        ],
        outputs: [],
    },
];

/* The ReactionsController class is responsible for handling reactions related to
Gmail and Google Calendar services. */
@Controller("reaction")
export class ReactionsController {
    /**
     * The constructor function periodically emits available reactions to a NATS
     * client for a Google provider.
     * @param {GmailService} gmailService - An instance of the GmailService class,
     * which provides methods for interacting with the Gmail API.
     * @param {CalendarService} calendarService - The `calendarService` parameter
     * is an instance of the `CalendarService` class. It is used to interact with
     * the Google Calendar API and perform operations such as adding events to the
     * calendar.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is injected using the `@Inject` decorator. It is used to
     * emit a heartbeat event to the NATS server every 5 seconds. The emitted
     * event contains an array of available reactions that can be triggered by the
     * Google provider
     */
    constructor(
        public readonly gmailService: GmailService,
        public readonly calendarService: CalendarService,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    @MessagePattern("provider.google.reaction.gmail.send")
    /**
     * The function `sendEmail` is an asynchronous function that takes a
     * `commonReactionInput` parameter and uses the `gmailService` to send an
     * email.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<SendEmailInput>`. It is an input object that contains
     * the necessary data for sending an email. The `SendEmailInput` is a generic
     * type that specifies the specific data required for sending an email.
     * @returns a Promise that resolves to void.
     */
    async sendEmail(
        @Payload() commonReactionInput: CommonReactionInput<SendEmailInput>,
    ): Promise<void> {
        return await this.gmailService.sendEmail(commonReactionInput);
    }

    @MessagePattern("provider.google.reaction.calendar.event.add")
    /**
     * The function `addEvent` takes a `commonReactionInput` and calls the
     * `addEvent` method of the `calendarService` with that input.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<AddEventInput>`. It is an input object that contains
     * the necessary data for adding an event to a calendar. The `AddEventInput`
     * type specifies the specific data fields required for adding an event.
     * @returns a Promise that resolves to void.
     */
    async addEvent(
        @Payload() commonReactionInput: CommonReactionInput<AddEventInput>,
    ): Promise<void> {
        return await this.calendarService.addEvent(commonReactionInput);
    }
}
