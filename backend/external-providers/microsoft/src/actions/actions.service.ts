/*
 * File Name: actions.service.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

import { HttpService } from "@nestjs/axios";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ClientProxy } from "@nestjs/microservices";
import { TokensService } from "../tokens/tokens.service";
import { from, lastValueFrom, map, mergeMap } from "rxjs";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { FlowActionData } from "./dtos/flow-action-data.dto";
import { TodoNotification } from "./dtos/todo-notification.dto";
import { ReactionsService } from "../reactions/reactions.service";
import { SubscribeTodoInput } from "./dtos/subscribe-todo-input.dto";
import { TasksTodoGetInput } from "../dtos/tasks-todo-get-input.dto";
import { TasksTodoGetOutput } from "../dtos/tasks-todo-get-output.dto";
import {
    CommonReactionInput,
    signUserState,
    UserProviderTokens,
    verifyUserState,
} from "@tuxify/common";
import { CommonSubscribeInput } from "./dtos/common-subscribe-input.dto";
import { OutlookGetEmailInput } from "../dtos/outlook-get-email-input.dto";
import { SubscribeOutlookInput } from "./dtos/subscribe-outlook-input.dto";
import { OutlookGetEmailOutput } from "../dtos/outlook-get-email-output.dto";
import { OutlookMessageNotification } from "./dtos/outlook-message-notification.dto";

/* The ActionsService class is responsible for subscribing to Microsoft Outlook
and Microsoft Todo notifications, receiving and processing the notifications,
and emitting the processed data to a NATS client. */
const GRAPH_SUBSCRIPTIONS = "https://graph.microsoft.com/v1.0/subscriptions";
/** Graph allows about 3 days for mail and To Do subscriptions: renew every 12 hours. */
const SUBSCRIPTION_TTL_MS = 2 * 24 * 60 * 60 * 1000;
const subscriptionExpiration = (): string =>
    new Date(Date.now() + SUBSCRIPTION_TTL_MS).toISOString();

/** `Users/{id}/todo/lists/{listId}/tasks/{taskId}` (resource of a To Do notification). */
export function parseTodoResource(
    resource: string | undefined,
): { listId: string; taskId: string } | null {
    const match = /todo\/lists\/([^/]+)\/tasks\/([^/]+)/i.exec(resource ?? "");
    return match
        ? {
              listId: decodeURIComponent(match[1]),
              taskId: decodeURIComponent(match[2]),
          }
        : null;
}

@Injectable()
export class ActionsService {
    private readonly logger: Logger = new Logger(ActionsService.name);

    /**
     * The constructor function initializes the class with injected dependencies
     * for NATS client, reaction service, HTTP service, and tokens service.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is of type
     * `ClientProxy` and is injected using the `@Inject` decorator. It is used to
     * communicate with a NATS server, which is a lightweight and high-performance
     * messaging system.
     * @param {ReactionsService} reactionService - The `reactionService` parameter
     * is an instance of the `ReactionsService` class. It is used to perform
     * operations related to reactions.
     * @param {HttpService} httpService - The `httpService` parameter is an
     * instance of the `HttpService` class. It is used to make HTTP requests to
     * external APIs or services.
     * @param {TokensService} tokensService - The `tokensService` parameter is an
     * instance of the `TokensService` class. It is used to perform operations
     * related to tokens, such as generating and validating tokens.
     */
    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
        private readonly reactionService: ReactionsService,
        private readonly httpService: HttpService,
        private readonly tokensService: TokensService,
    ) {}

    /**
     * The Graph clientState is echoed back in every notification, and the
     * notification endpoint is public: sign the user id with
     * MICROSOFT_WEBHOOK_SECRET so that a forged notification cannot target
     * another user.
     */
    private genState(userId: number): string {
        return signUserState(
            userId,
            process.env.MICROSOFT_WEBHOOK_SECRET ?? "",
        );
    }

    /** Returns the user id of a signed clientState, or null when it is invalid. */
    private parseState(state: string): number | null {
        return verifyUserState(
            state,
            process.env.MICROSOFT_WEBHOOK_SECRET ?? "",
        );
    }

    /**
     * The function `subscribeToOutlook` subscribes a user to receive
     * notifications for new emails in their Outlook inbox.
     * @param csi - The parameter `csi` is of type
     * `CommonSubscribeInput<SubscribeOutlookInput>`. It is an input object that
     * contains the necessary information for subscribing to Outlook. It likely
     * includes properties such as `userId`, which represents the user for whom
     * the subscription is being created.
     * @returns a Promise that resolves to the response data from the HTTP POST
     * request to create a subscription to Outlook.
     */
    public async subscribeToOutlook(
        csi: CommonSubscribeInput<SubscribeOutlookInput>,
    ): Promise<any> {
        this.logger.debug(`Subscribing to Outlook for user ${csi.userId}`);
        return from(this.tokensService.getTokens(csi.userId)).pipe(
            mergeMap((userProviderTokens: UserProviderTokens) => {
                const { accessToken } = userProviderTokens;
                const state = this.genState(csi.userId);
                const payload = {
                    changeType: "created",
                    notificationUrl: `${process.env.API_BASE_URL}/providers/microsoft/action/outlook`,
                    resource: "me/mailFolders('Inbox')/messages",
                    expirationDateTime: subscriptionExpiration(),
                    clientState: state,
                };
                try {
                    return this.httpService.post(
                        "https://graph.microsoft.com/v1.0/subscriptions",
                        payload,
                        {
                            headers: {
                                Authorization: `Bearer ${accessToken}`,
                            },
                        },
                    );
                } catch (e) {
                    this.logger.error(e);
                    throw e;
                }
            }),
            map((response) => response.data),
        );
    }

    /**
     * The function `subscribeToTodo` subscribes a user to receive notifications
     * for new tasks in a specific todo task list.
     * @param csi - The parameter `csi` is of type
     * `CommonSubscribeInput<SubscribeTodoInput>`. It contains the following
     * properties:
     * @returns a Promise that resolves to any data.
     */
    public async subscribeToTodo(
        csi: CommonSubscribeInput<SubscribeTodoInput>,
    ): Promise<any> {
        this.logger.debug(`Subscribing to Todo for user ${csi.userId}`);
        return from(this.tokensService.getTokens(csi.userId)).pipe(
            mergeMap((userProviderTokens: UserProviderTokens) => {
                const { accessToken } = userProviderTokens;
                const state = this.genState(csi.userId);
                const payload = {
                    changeType: "created",
                    notificationUrl: `${process.env.API_BASE_URL}/providers/microsoft/action/todo`,
                    resource: `me/todo/lists/${csi.input.todoTaskListId}/tasks`,
                    expirationDateTime: subscriptionExpiration(),
                    clientState: state,
                };
                try {
                    return this.httpService.post(
                        "https://graph.microsoft.com/v1.0/subscriptions",
                        payload,
                        {
                            headers: {
                                Authorization: `Bearer ${accessToken}`,
                            },
                        },
                    );
                } catch (e) {
                    this.logger.error(e);
                    throw e;
                }
            }),
            map((response) => response.data),
        );
    }

    /**
     * The function receives an email notification from Outlook, retrieves the
     * email data, and emits a flow action event with the email data.
     * @param {OutlookMessageNotification} data - OutlookMessageNotification -
     * This is the data object that contains information about the received email
     * notification from Outlook.
     */
    public async receiveEmail(data: OutlookMessageNotification): Promise<void> {
        for (const notification of data?.value ?? []) {
            const userId = this.parseState(notification.clientState);
            if (userId === null) {
                this.logger.warn(
                    "Ignoring an Outlook notification with an invalid clientState",
                );
                continue;
            }
            const actionReactionInput: CommonReactionInput<OutlookGetEmailInput> =
                {
                    userId,
                    input: {
                        messageId: notification.resourceData.id,
                    },
                };
            const emailData: OutlookGetEmailOutput =
                await lastValueFrom<OutlookGetEmailOutput>(
                    this.reactionService.getEmail(actionReactionInput),
                );
            const flowActionData: FlowActionData = {
                userId,
                actionName: "provider.microsoft.action.outlook",
                data: emailData,
            };
            this.natsClient.emit("flows.actions", flowActionData);
        }
    }

    /**
     * Microsoft Graph sends notifications as `{ value: [...] }`, like for
     * Outlook: each one is checked separately.
     */
    public async receiveTodo(data: {
        value?: TodoNotification[];
    }): Promise<void> {
        for (const notification of data?.value ?? []) {
            const userId = this.parseState(notification.clientState);
            if (userId === null) {
                this.logger.warn(
                    "Ignoring a To Do notification with an invalid clientState",
                );
                continue;
            }
            const task = parseTodoResource(notification.resource);
            if (!task) {
                this.logger.warn(
                    "Ignoring a To Do notification without a task resource",
                );
                continue;
            }
            const actionReactionInput: CommonReactionInput<TasksTodoGetInput> =
                {
                    userId,
                    // the list and the task come from the resource path (B5: both used
                    // to be the task id)
                    input: task,
                };
            const todoData: TasksTodoGetOutput =
                await lastValueFrom<TasksTodoGetOutput>(
                    this.reactionService.getTask(actionReactionInput),
                );
            const flowActionData: FlowActionData = {
                userId,
                actionName: "provider.microsoft.action.todo",
                data: todoData,
            };
            this.natsClient.emit("flows.actions", flowActionData);
        }
    }

    /**
     * B2: Graph subscriptions expire after a few days and were never renewed, so
     * Outlook and To Do triggers stopped working one day after the flow was saved.
     * Every 12 hours, extend the Tuxify subscriptions of every linked user.
     */
    @Cron(CronExpression.EVERY_12_HOURS, { name: "renewGraphSubscriptions" })
    public async renewSubscriptions(): Promise<number> {
        const notificationPrefix = `${process.env.API_BASE_URL}/providers/microsoft/action/`;
        let renewed = 0;
        let links: { userId: number; accessToken: string }[];
        try {
            links = await this.tokensService.getAllTokens();
        } catch (error) {
            this.logger.error(
                `Cannot list the Microsoft links: ${error?.message ?? error}`,
            );
            return 0;
        }
        for (const { userId, accessToken } of links) {
            const headers = { Authorization: `Bearer ${accessToken}` };
            try {
                const { data } = await lastValueFrom(
                    this.httpService.get(GRAPH_SUBSCRIPTIONS, { headers }),
                );
                for (const subscription of data?.value ?? []) {
                    if (
                        !String(subscription.notificationUrl ?? "").startsWith(
                            notificationPrefix,
                        )
                    )
                        continue;
                    await lastValueFrom(
                        this.httpService.patch(
                            `${GRAPH_SUBSCRIPTIONS}/${subscription.id}`,
                            { expirationDateTime: subscriptionExpiration() },
                            { headers },
                        ),
                    );
                    renewed++;
                }
            } catch (error) {
                this.logger.warn(
                    `Could not renew the subscriptions of user ${userId}: ${error?.message ?? error}`,
                );
            }
        }
        this.logger.log(`Renewed ${renewed} Microsoft Graph subscription(s)`);
        return renewed;
    }
}
