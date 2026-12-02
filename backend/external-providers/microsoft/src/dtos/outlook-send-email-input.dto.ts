/*
SPDX-License-Identifier: MIT
File Name: outlook-send-email-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for outlook send email input

Copyright (c) 2023 Tux Inc.
*/

/* The OutlookSendEmailInput class represents the input parameters for sending an
email using Outlook. */
export class OutlookSendEmailInput {
    from: string;
    to: string;
    subject: string;
    body: string;
}
