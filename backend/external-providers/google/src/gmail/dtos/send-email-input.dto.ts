/*
SPDX-License-Identifier: MIT
File Name: send-email-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: SendEmailInput DTO for SendEmailInput DTO logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

/* The `SendEmailInput` class represents the input data for sending an email,
including the sender, recipient, subject, and body. */
export class SendEmailInput {
    from: string;
    to: string;
    subject: string;
    body: string;
}
