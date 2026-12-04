/*
SPDX-License-Identifier: MIT
File Name: reactions.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: ReactionsController for ReactionsController logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { Controller } from "@nestjs/common";
import { GmailService } from "../gmail/gmail.service.js";
import { CommonReactionInput } from "@tuxify/common";
import { CalendarService } from "../calendar/calendar.service.js";
import { AddEventInput } from "../calendar/dtos/add-event-input.dto.js";
import { SendEmailInput } from "../gmail/dtos/send-email-input.dto.js";
import { MessagePattern, Payload } from "@nestjs/microservices";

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
     */
    constructor(
        public readonly gmailService: GmailService,
        public readonly calendarService: CalendarService,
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
