// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
