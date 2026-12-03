/*
 * SPDX-License-Identifier: MIT
 * File Name: reactions.controller.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { Observable } from "rxjs";
import { Controller } from "@nestjs/common";
import { ReactionsService } from "./reactions.service.js";
import { CommonReactionInput } from "@tuxify/common";
import { TasksListInput } from "../dtos/tasks-list-input.dto.js";
import { TasksTodoInput } from "../dtos/tasks-todo-input.dto.js";
import { TasksTodoOutput } from "../dtos/tasks-todo-output.dto.js";
import { TasksListOutput } from "../dtos/tasks-list-output.dto.js";
import { OneNotePageInput } from "../dtos/onenote-page-input.dto.js";
import { OneNotePageOutput } from "../dtos/onenote-page-output.dto.js";
import { TasksTodoDeleteInput } from "../dtos/tasks-todo-delete-input.dto.js";
import { TasksListDeleteInput } from "../dtos/tasks-list-delete-input.dto.js";
import { OutlookSendEmailInput } from "../dtos/outlook-send-email-input.dto.js";
import { MessagePattern, Payload } from "@nestjs/microservices";

/* The ReactionsController class is a TypeScript controller that handles various
reactions related to Microsoft services such as OneNote, Outlook, and Microsoft
To Do. */
@Controller("reactions")
export class ReactionsController {
    /**
     * The constructor function periodically emits a list of available reactions
     * to a NATS client.
     * @param {ReactionsService} reactionsService - The `reactionsService`
     * parameter is an instance of the `ReactionsService` class. It is used to
     * perform actions related to reactions, such as creating, deleting, or
     * retrieving reactions.
     */
    constructor(public readonly reactionsService: ReactionsService) {}

    @MessagePattern("provider.microsoft.reaction.onenote.create")
    /**
     * The function `createOneNotePage` takes a `commonReactionInput` and returns
     * an observable of type `OneNotePageOutput`.
     * @param commonReactionInput - A generic input object that contains the
     * necessary data for creating a OneNote page. It is of type
     * CommonReactionInput<OneNotePageInput>.
     * @returns an Observable of type OneNotePageOutput.
     */
    createOneNotePage(
        @Payload() commonReactionInput: CommonReactionInput<OneNotePageInput>,
    ): Observable<OneNotePageOutput> {
        return this.reactionsService.createOneNotePage(commonReactionInput);
    }

    @MessagePattern("provider.microsoft.reaction.outlook.send")
    /**
     * The function sends an email using the Outlook API.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<OutlookSendEmailInput>`. It is an input object that
     * contains the necessary information to send an email using Outlook. The
     * `OutlookSendEmailInput` is a specific type of input object that contains
     * the details of the
     * @returns an Observable<any>.
     */
    sendEmail(
        @Payload()
        commonReactionInput: CommonReactionInput<OutlookSendEmailInput>,
    ): Observable<any> {
        return this.reactionsService.sendEmail(commonReactionInput);
    }

    @MessagePattern("provider.microsoft.reaction.tasks.list.create")
    /**
     * The function creates a task list using the input provided and returns an
     * observable of the output.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<TasksListInput>`. It is an input object that contains
     * the necessary data to create a task list. The `TasksListInput` is a generic
     * type that represents the specific input data for creating a task list.
     * @returns an Observable of type TasksListOutput.
     */
    createList(
        @Payload() commonReactionInput: CommonReactionInput<TasksListInput>,
    ): Observable<TasksListOutput> {
        return this.reactionsService.createTaskList(commonReactionInput);
    }

    @MessagePattern("provider.microsoft.reaction.tasks.list.delete")
    /**
     * The function `deleteList` takes a `commonReactionInput` as a parameter and
     * calls the `deleteTaskList` method of the `reactionsService` to delete a
     * task list.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<TasksListDeleteInput>`. It is an input object that
     * contains the necessary information to delete a task list. The
     * `TasksListDeleteInput` is a specific type that represents the input for
     * deleting a task list.
     * @returns The deleteList function is returning an Observable.
     */
    deleteList(
        @Payload()
        commonReactionInput: CommonReactionInput<TasksListDeleteInput>,
    ): Observable<any> {
        return this.reactionsService.deleteTaskList(commonReactionInput);
    }

    @MessagePattern("provider.microsoft.reaction.tasks.todo.create")
    /**
     * The function creates a task using the common reaction input and returns an
     * observable of the tasks todo output.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<TasksTodoInput>`. It is an input object that contains
     * the necessary data to create a task.
     * @returns The createTask function is returning an Observable of type
     * TasksTodoOutput.
     */
    createTask(
        @Payload() commonReactionInput: CommonReactionInput<TasksTodoInput>,
    ): Observable<TasksTodoOutput> {
        return this.reactionsService.createTask(commonReactionInput);
    }

    @MessagePattern("provider.microsoft.reaction.tasks.todo.delete")
    /**
     * The function `deleteTask` takes a `commonReactionInput` as a parameter and
     * returns an Observable that calls the `deleteTask` method of the
     * `reactionsService`.
     * @param commonReactionInput - The `commonReactionInput` parameter is of type
     * `CommonReactionInput<TasksTodoDeleteInput>`. It is an input object that
     * contains the necessary information to delete a task.
     * @returns The deleteTask function is returning an Observable.
     */
    deleteTask(
        @Payload()
        commonReactionInput: CommonReactionInput<TasksTodoDeleteInput>,
    ): Observable<any> {
        return this.reactionsService.deleteTask(commonReactionInput);
    }
}
