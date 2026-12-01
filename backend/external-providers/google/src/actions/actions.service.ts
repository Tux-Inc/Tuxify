/*
File Name: actions.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Actions service for Actions service logic and routes definition
Copyright (c) 2023 Tux Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the 'Software'), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

import { lastValueFrom } from "rxjs";
import { HttpService } from "@nestjs/axios";
import { ClientProxy } from "@nestjs/microservices";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { TokensService } from "../tokens/tokens.service";
import {
    GmailPubsubPublishEvent,
    PubsubPushBody,
} from "./events/gmail-pubsub-publish.event";

const GMAIL_API = "https://gmail.googleapis.com/gmail/v1/users/me";
export const GMAIL_RECEIVE_ACTION = "provider.google.action.gmail.receive";

export interface ReceivedEmail {
    from: string;
    subject: string;
    body: string;
}

/**
 * Gmail trigger. A push notification only says that the mailbox of an address
 * changed: find the Tuxify user who linked that address, read the newest unread
 * message of the inbox, and trigger the flows of that user with it.
 */
@Injectable()
export class ActionsService {
    private readonly logger = new Logger(ActionsService.name);
    /**
     * Newest message already handled per user: Gmail also notifies other changes
     * of the mailbox (labels, read state), which must not trigger the flows again.
     * Kept in memory, which is enough with a single replica of this service.
     */
    private readonly lastMessageByUser = new Map<number, string>();

    constructor(
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
        private readonly httpService: HttpService,
        private readonly tokensService: TokensService,
    ) {}

    public async receiveEmail(push: PubsubPushBody): Promise<void> {
        const event = ActionsService.decode(push);
        if (!event) {
            this.logger.warn(
                "Ignoring a Gmail notification without a valid payload",
            );
            return;
        }
        const link = await this.tokensService.findByAccount(event.emailAddress);
        if (!link) {
            this.logger.warn(
                "Ignoring a Gmail notification for an address that no user linked",
            );
            return;
        }
        let message: any;
        try {
            message = await this.getNewestUnreadMessage(link.accessToken);
        } catch (error) {
            const status = error?.response?.status ?? error?.message ?? error;
            this.logger.warn(
                `Could not read the Gmail inbox of user ${link.userId}: ${status}`,
            );
            return;
        }
        if (!message || this.lastMessageByUser.get(link.userId) === message.id)
            return;
        this.lastMessageByUser.set(link.userId, message.id);
        this.natsClient.emit("flows.actions", {
            userId: link.userId,
            actionName: GMAIL_RECEIVE_ACTION,
            data: ActionsService.toReceivedEmail(message),
        });
    }

    private static decode(
        push: PubsubPushBody,
    ): GmailPubsubPublishEvent | null {
        try {
            const event = JSON.parse(
                Buffer.from(push?.message?.data ?? "", "base64").toString(
                    "utf8",
                ),
            );
            return typeof event?.emailAddress === "string" ? event : null;
        } catch {
            return null;
        }
    }

    private async getNewestUnreadMessage(
        accessToken: string,
    ): Promise<any | null> {
        const headers = { Authorization: `Bearer ${accessToken}` };
        const { data: list } = await lastValueFrom(
            this.httpService.get(`${GMAIL_API}/messages`, {
                headers,
                params: { labelIds: ["INBOX", "UNREAD"], maxResults: 1 },
                paramsSerializer: { indexes: null }, // labelIds=INBOX&labelIds=UNREAD
            }),
        );
        const id = list?.messages?.[0]?.id;
        if (!id) return null;
        const { data: message } = await lastValueFrom(
            this.httpService.get(`${GMAIL_API}/messages/${id}`, {
                headers,
                params: { format: "full" },
            }),
        );
        return message;
    }

    /** from / subject / body, the outputs declared by the Gmail action. */
    static toReceivedEmail(message: any): ReceivedEmail {
        const headers: { name: string; value: string }[] =
            message?.payload?.headers ?? [];
        const header = (name: string) =>
            headers.find((h) => h.name.toLowerCase() === name)?.value ?? "";
        return {
            from: header("from"),
            subject: header("subject"),
            body:
                ActionsService.plainText(message?.payload) ??
                message?.snippet ??
                "",
        };
    }

    private static plainText(part: any): string | null {
        if (!part) return null;
        if (part.mimeType === "text/plain" && part.body?.data) {
            return Buffer.from(part.body.data, "base64url").toString("utf8");
        }
        for (const child of part.parts ?? []) {
            const text = ActionsService.plainText(child);
            if (text !== null) return text;
        }
        return null;
    }
}
