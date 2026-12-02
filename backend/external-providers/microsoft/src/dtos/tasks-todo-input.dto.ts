/*
 * SPDX-License-Identifier: MIT
 * File Name: tasks-todo-input.dto.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

/* The TasksTodoInput class is used to represent the input for creating a new task
in a to-do list, including the list ID, title, and content of the task. */
export class TasksTodoInput {
    listId: string;
    title: string;
    content: string;
}
