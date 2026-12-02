/*
 * SPDX-License-Identifier: MIT
 * File Name: tasks-list-delete-input.dto.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

/* The code is defining an interface named `TasksListDeleteInput`. This interface
has a single property `listId` of type `string`. The purpose of this interface
is to define the structure of the input data required for deleting a tasks
list. */
export interface TasksListDeleteInput {
    listId: string;
}
