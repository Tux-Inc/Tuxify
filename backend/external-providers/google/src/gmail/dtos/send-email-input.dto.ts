// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The `SendEmailInput` class represents the input data for sending an email,
including the sender, recipient, subject, and body. */
export class SendEmailInput {
    from: string;
    to: string;
    subject: string;
    body: string;
}
