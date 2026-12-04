/*
 * SPDX-License-Identifier: MIT
 * File Name: outlook-message-notification.dto.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

/* The `export interface OutlookMessageNotification` is defining a TypeScript
interface named `OutlookMessageNotification`. */
export interface OutlookMessageNotification {
    value: {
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
    }[];
}
