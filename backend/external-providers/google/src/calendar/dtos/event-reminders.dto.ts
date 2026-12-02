// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { EventReminder } from "./event-reminder.dto";

/* The EventReminders class represents a collection of event reminders, with an
option to use default reminders and an array of overrides. */
export class EventReminders {
    useDefault: boolean;
    overrides: EventReminder[];
}
