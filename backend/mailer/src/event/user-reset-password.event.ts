// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The UserResetPasswordEvent class represents an event where a user requests to
reset their password and contains the user's email and reset link. */
export class UserResetPasswordEvent {
    /**
     * The constructor function takes in an email and a reset link as parameters
     * and assigns them to the corresponding properties of the class.
     * @param {string} email - A string representing the email address of the
     * user.
     * @param {string} resetLink - A string representing the reset link for the
     * user's account.
     */
    constructor(
        public readonly email: string,
        public readonly resetLink: string,
    ) {}
}
