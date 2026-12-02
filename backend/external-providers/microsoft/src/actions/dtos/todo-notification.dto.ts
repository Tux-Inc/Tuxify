/*
SPDX-License-Identifier: MIT
File Name: todo-notification.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for todo notification

Copyright (c) 2023 Tux Inc.
*/

/* The `TodoNotification` interface is defining the structure of an object that
represents a notification for a todo item. It has the following properties: */
export interface TodoNotification {
    subscriptionId: string;
    subscriptionExpirationDateTime: string;
    changeType: string;
    resource: string;
    resourceData: {
        "@odata.type": string;
        "@odata.id": string;
        "@odata.etag": string;
        id: string;
    };
    clientState: string;
    tenantId: string;
}
