/*
SPDX-License-Identifier: MIT
File Name: event-reminders.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: EventReminders DTO for EventReminders DTO logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { EventReminder } from "./event-reminder.dto.js";

/* The EventReminders class represents a collection of event reminders, with an
option to use default reminders and an array of overrides. */
export class EventReminders {
    useDefault: boolean;
    overrides: EventReminder[];
}
