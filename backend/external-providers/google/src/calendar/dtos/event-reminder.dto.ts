/*
SPDX-License-Identifier: MIT
File Name: event-reminder.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: EventReminder DTO for EventReminder DTO logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

/* The EventReminder class represents an event reminder with a method and a number
of minutes. */
export class EventReminder {
    method: string;
    minutes: number;
}
