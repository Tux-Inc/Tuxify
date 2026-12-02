/*
SPDX-License-Identifier: MIT
File Name: mailer-wrapper.controller.spec.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Test for mailer wrapper controller file
Copyright (c) 2023 Tux Inc.
*/

import type { Mock } from "vitest";
import { MailerWrapperController } from "./mailer-wrapper.controller.js";

describe("MailerWrapperController", () => {
    let sendMail: Mock;
    let controller: MailerWrapperController;

    beforeEach(() => {
        sendMail = vi.fn().mockResolvedValue({});
        controller = new MailerWrapperController({ sendMail } as any);
    });

    it("sends the confirmation email with its link to the new user", () => {
        controller.handleUserCreated({
            email: "jane@example.com",
            confirmationLink:
                "https://tuxify.tux-inc.com/auth/confirm-email?token=abc",
        });
        expect(sendMail).toHaveBeenCalledWith({
            to: "jane@example.com",
            subject: "Confirm your email",
            template: "confirm-email",
            context: {
                link: "https://tuxify.tux-inc.com/auth/confirm-email?token=abc",
            },
        });
    });

    it("sends the reset password email with its link", () => {
        controller.handleUserResetPassword({
            email: "jane@example.com",
            resetLink:
                "https://tuxify.tux-inc.com/auth/reset-password?token=xyz",
        } as any);
        expect(sendMail).toHaveBeenCalledWith({
            to: "jane@example.com",
            subject: "Reset your password",
            template: "reset-password",
            context: {
                link: "https://tuxify.tux-inc.com/auth/reset-password?token=xyz",
            },
        });
    });

    it("does not crash the service when the SMTP server refuses the email", async () => {
        sendMail.mockRejectedValue(new Error("535 authentication failed"));
        expect(() =>
            controller.handleUserCreated({
                email: "jane@example.com",
                confirmationLink: "x",
            }),
        ).not.toThrow();
        await new Promise((resolve) => setImmediate(resolve));
    });
});
