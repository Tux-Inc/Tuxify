// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The `export interface IssueCommentInput` is defining a TypeScript interface
called `IssueCommentInput`. This interface specifies the structure of an object
that represents the input for adding a comment to an issue. It has four
properties: */
export interface IssueCommentInput {
    owner: string;
    repository: string;
    issue_number: number;
    body: string;
}
