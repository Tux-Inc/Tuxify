/*
File Name: mailer-wrapper.controller.spec.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Test for mailer wrapper controller file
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

import { MailerWrapperController } from "./mailer-wrapper.controller";

describe("MailerWrapperController", () => {
    let sendMail: jest.Mock;
    let controller: MailerWrapperController;

    beforeEach(() => {
        sendMail = jest.fn().mockResolvedValue({});
        controller = new MailerWrapperController({ sendMail } as any);
    });

    it("sends the confirmation email with its link to the new user", () => {
        controller.handleUserCreated({
            email: "jane@example.com",
            confirmationLink: "https://tuxify.fr/auth/confirm-email?token=abc",
        });
        expect(sendMail).toHaveBeenCalledWith({
            to: "jane@example.com",
            subject: "Confirm your email",
            template: "confirm-email",
            context: { link: "https://tuxify.fr/auth/confirm-email?token=abc" },
        });
    });

    it("sends the reset password email with its link", () => {
        controller.handleUserResetPassword({
            email: "jane@example.com",
            resetLink: "https://tuxify.fr/auth/reset-password?token=xyz",
        } as any);
        expect(sendMail).toHaveBeenCalledWith({
            to: "jane@example.com",
            subject: "Reset your password",
            template: "reset-password",
            context: {
                link: "https://tuxify.fr/auth/reset-password?token=xyz",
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
