/*
 * SPDX-License-Identifier: MIT
 * File Name: actions.controller.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { ActionsService } from "./actions.service.js";
import { EventPattern, Payload } from "@nestjs/microservices";
import { Controller } from "@nestjs/common";
import { TodoNotification } from "./dtos/todo-notification.dto.js";
import { SubscribeTodoInput } from "./dtos/subscribe-todo-input.dto.js";
import { CommonSubscribeInput } from "./dtos/common-subscribe-input.dto.js";
import { SubscribeOutlookInput } from "./dtos/subscribe-outlook-input.dto.js";
import { OutlookMessageNotification } from "./dtos/outlook-message-notification.dto.js";

/* The ActionsController class is responsible for handling actions and
subscriptions related to Microsoft services such as Outlook and Todo. */
@Controller("actions")
export class ActionsController {
    /**
     * The constructor function periodically emits available actions to a NATS
     * client.
     * @param {ActionsService} actionsService - The `actionsService` parameter is
     * of type `ActionsService`. It is a service that provides methods for
     * performing actions related to the application's functionality.
     */
    constructor(public readonly actionsService: ActionsService) {}

    @EventPattern("provider.microsoft.subscribe.outlook")
    /**
     * The function `subscribeToOutlook` is an asynchronous function that takes a
     * payload and subscribes to Outlook using the provided input.
     * @param csi - The `csi` parameter is of type
     * `CommonSubscribeInput<SubscribeOutlookInput>`. It is an input object that
     * contains the necessary information for subscribing to Outlook. The
     * `CommonSubscribeInput` is a generic type that takes `SubscribeOutlookInput`
     * as its type argument.
     * @returns a Promise that resolves to void.
     */
    async subscribeToOutlook(
        @Payload() csi: CommonSubscribeInput<SubscribeOutlookInput>,
    ): Promise<void> {
        return await this.actionsService.subscribeToOutlook(csi);
    }

    @EventPattern("provider.microsoft.subscribe.todo")
    /**
     * The function "subscribeToTodo" is an asynchronous function that takes a
     * payload and subscribes to a todo item.
     * @param csi - The `csi` parameter is of type
     * `CommonSubscribeInput<SubscribeTodoInput>`. It is an input object that
     * contains the necessary information for subscribing to a todo.
     * @returns a Promise that resolves to void.
     */
    async subscribeToTodo(
        @Payload() csi: CommonSubscribeInput<SubscribeTodoInput>,
    ): Promise<void> {
        return await this.actionsService.subscribeToTodo(csi);
    }

    @EventPattern("provider.microsoft.action.outlook")
    /**
     * The `receiveEmail` function is an asynchronous function that receives an
     * Outlook message notification and passes it to the `receiveEmail` method of
     * the `actionsService` object.
     * @param {OutlookMessageNotification} data - The `data` parameter is of type
     * `OutlookMessageNotification` and represents the payload of the email
     * notification received.
     */
    async receiveEmail(
        @Payload() data: OutlookMessageNotification,
    ): Promise<void> {
        await this.actionsService.receiveEmail(data);
    }

    @EventPattern("provider.microsoft.action.todo")
    /**
     * The function "receiveTodoTask" receives a payload of data and calls the
     * "receiveTodo" function from the "actionsService" asynchronously.
     * @param {TodoNotification} data - The `data` parameter is of type
     * `TodoNotification` and is decorated with `@Payload()`. This means that it
     * is expected to receive the payload data from the incoming message. The
     * `TodoNotification` type represents the structure of the data being
     * received.
     */
    async receiveTodoTask(
        @Payload() data: { value?: TodoNotification[] },
    ): Promise<void> {
        await this.actionsService.receiveTodo(data);
    }
}
