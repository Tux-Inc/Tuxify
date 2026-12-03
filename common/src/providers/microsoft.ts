// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { defineProvider } from "./define-provider.js";

/** Manifest of the microsoft provider: its catalog, as shown in the flow editor. */
export const MICROSOFT_PROVIDER = defineProvider({
    name: "microsoft",
    title: "Microsoft",
    image: "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg",
    description:
        "Microsoft is a service that provides a lot of services like Office 365, Azure, etc.",
    actions: [
        {
            name: "provider.microsoft.action.outlook",
            type: "action",
            title: "New email",
            description: "Trigger when a new email arrives",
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
        {
            name: "provider.microsoft.action.todo",
            type: "action",
            title: "New task",
            description: "Trigger when a new task is created",
            inputs: [
                {
                    name: "taskListId",
                    title: "Task list ID",
                    placeholder: "Enter the task list ID",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "title",
                    title: "Title",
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
            name: "provider.microsoft.reaction.onenote.create",
            type: "reaction",
            title: "Create a OneNote page",
            description: "Create a new OneNote page",
            inputs: [
                {
                    name: "title",
                    title: "Title",
                    placeholder: "title",
                    required: true,
                },
                {
                    name: "content",
                    title: "Content",
                    placeholder: "content",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "pageId",
                    title: "Page ID",
                },
            ],
        },
        {
            name: "provider.microsoft.reaction.outlook.send",
            type: "reaction",
            title: "Send an email",
            description: "Send an email to a recipient",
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
            name: "provider.microsoft.reaction.tasks.list.create",
            type: "reaction",
            title: "Create a new list",
            description: "Create a new list in Microsoft To Do",
            inputs: [
                {
                    name: "displayName",
                    title: "Display Name",
                    placeholder: "display name",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "listId",
                    title: "List ID",
                },
            ],
        },
        {
            name: "provider.microsoft.reaction.tasks.list.delete",
            type: "reaction",
            title: "Delete a list",
            description: "Delete a list in Microsoft To Do",
            inputs: [
                {
                    name: "listId",
                    title: "List ID",
                    placeholder: "list id",
                    required: true,
                },
            ],
            outputs: [],
        },
        {
            name: "provider.microsoft.reaction.tasks.todo.create",
            type: "reaction",
            title: "Create a new task",
            description: "Create a new task in Microsoft To Do",
            inputs: [
                {
                    name: "listId",
                    title: "List ID",
                    placeholder: "list id",
                    required: true,
                },
                {
                    name: "title",
                    title: "Title",
                    placeholder: "title",
                    required: true,
                },
                {
                    name: "content",
                    title: "Content",
                    placeholder: "content",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "taskId",
                    title: "Task ID",
                },
            ],
        },
        {
            name: "provider.microsoft.reaction.tasks.todo.delete",
            type: "reaction",
            title: "Delete a task",
            description: "Delete a task in Microsoft To Do",
            inputs: [
                {
                    name: "listId",
                    title: "List ID",
                    placeholder: "list id",
                    required: true,
                },
                {
                    name: "taskId",
                    title: "Task ID",
                    placeholder: "task id",
                    required: true,
                },
            ],
            outputs: [],
        },
    ],
    webhooks: ["outlook", "todo"],
});
