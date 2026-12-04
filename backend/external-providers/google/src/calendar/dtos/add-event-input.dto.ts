/*
SPDX-License-Identifier: MIT
File Name: add-event-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: AddEventInput DTO for AddEventInput DTO logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

/* The AddEventInput class represents the input for adding an event to a calendar. */
export class AddEventInput {
    calendarId: string;
    summary: string;
    description: string;
    start: string;
    end: string;
}
