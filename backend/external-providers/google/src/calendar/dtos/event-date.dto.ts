/*
SPDX-License-Identifier: MIT
File Name: event-date.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: EventDate DTO for EventDate DTO logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

/* The EventDate class represents a date and time for an event, along with its
time zone. */
export class EventDate {
    dateTime: string;
    timeZone: string;
}
