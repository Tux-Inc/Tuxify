// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The `export interface IssueOpenInput` is defining a TypeScript interface called
`IssueOpenInput`. This interface specifies the structure of an object that is
used as input when opening an issue. It has three properties: `owner` (a string
representing the owner of the repository), `repo` (a string representing the
repository name), and `issue_number` (a number representing the issue number).
This interface can be exported and used in other parts of the codebase. */
export interface IssueOpenInput {
    owner: string;
    repo: string;
    issue_number: number;
}
