/*
SPDX-License-Identifier: MIT
File Name: event.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Event DTO for Event DTO logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { EventDate } from "./event-date.dto.js";
import { EventAttendee } from "./event-attendee.dto.js";
import { EventReminders } from "./event-reminders.dto.js";

/* The Event class represents an event with properties such as summary, location,
description, start and end dates, recurrence, attendees, and reminders. */
export class Event {
    summary: string;
    location?: string;
    description: string;
    start: EventDate;
    end: EventDate;
    recurrence?: string[];
    attendees?: EventAttendee[];
    reminders?: EventReminders;
}
