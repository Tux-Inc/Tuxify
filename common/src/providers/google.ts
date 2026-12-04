// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { defineProvider } from "./define-provider.js";

/** Manifest of the google provider: its catalog, as shown in the flow editor. */
export const GOOGLE_PROVIDER = defineProvider({
    name: "google",
    title: "Google",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg",
    description:
        "Google service including Gmail, Sheets, Docs and many more...",
    actions: [
        {
            name: "provider.google.action.gmail.receive",
            type: "action",
            title: "Receive an email",
            description:
                "Triggered when a new email is received on your Gmail account",
            inputs: [],
            outputs: [
                {
                    name: "from",
                    title: "From",
                },
                {
                    name: "subject",
                    title: "Subject",
                },
                {
                    name: "body",
                    title: "Body",
                },
            ],
        },
    ],
    reactions: [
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
    ],
    webhooks: ["gmail.receive"],
});
