/*
SPDX-License-Identifier: MIT
File Name: gmail-pubsub-publish.event.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Gmail pubsub publish event interface for Gmail Pubsub Publish event
Copyright (c) 2023 Tux Inc.
*/

/** Data of a Gmail push notification (base64 JSON in message.data). */
export interface GmailPubsubPublishEvent {
    emailAddress: string;
    historyId: number;
}

/** Body that Google Pub/Sub pushes to the webhook. */
export interface PubsubPushBody {
    message?: {
        /** base64-encoded JSON GmailPubsubPublishEvent */
        data?: string;
        messageId?: string;
        publishTime?: string;
    };
    subscription?: string;
}
