/*
SPDX-License-Identifier: MIT
File Name: subscribe-todo-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for subscribe todo input

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface named `SubscribeTodoInput` in TypeScript.
This interface has a single property `todoTaskListId` of type `string`. The
purpose of this interface is to define the structure of the input data required
for subscribing to a todo task list. */
export interface SubscribeTodoInput {
    todoTaskListId: string;
}
