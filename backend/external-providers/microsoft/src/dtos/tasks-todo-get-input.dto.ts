/*
SPDX-License-Identifier: MIT
File Name: tasks-todo-get-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for tasks todo get input

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `TasksTodoGetInput`. This interface
has two properties: `listId` of type `string` and `taskId` of type `string`.
The `export` keyword is used to make this interface accessible outside of the
current module. */
export interface TasksTodoGetInput {
    listId: string;
    taskId: string;
}
