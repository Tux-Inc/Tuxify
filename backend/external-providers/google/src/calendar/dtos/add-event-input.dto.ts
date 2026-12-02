// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The AddEventInput class represents the input for adding an event to a calendar. */
export class AddEventInput {
    calendarId: string;
    summary: string;
    description: string;
    start: string;
    end: string;
}
