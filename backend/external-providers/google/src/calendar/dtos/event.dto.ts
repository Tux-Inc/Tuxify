// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { EventDate } from "./event-date.dto";
import { EventAttendee } from "./event-attendee.dto";
import { EventReminders } from "./event-reminders.dto";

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
