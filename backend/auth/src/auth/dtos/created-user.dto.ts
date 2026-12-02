// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

/* The `CreatedUserDto` class represents the data transfer object for a newly
created user, containing their email and confirmation link. */
export class CreatedUserDto {
    constructor(
        public readonly email: string,
        public readonly confirmationLink: string,
    ) {}
}
