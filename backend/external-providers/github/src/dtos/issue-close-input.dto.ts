// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The `export interface IssueCloseInput` is defining a TypeScript interface
called `IssueCloseInput`. This interface specifies the structure of an object
that is used as input for closing an issue in a repository. It has three
properties: */
export interface IssueCloseInput {
    owner: string;
    repo: string;
    issue_number: number;
}
