// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The `export interface IssueOutput` is defining a TypeScript interface named
`IssueOutput`. An interface in TypeScript is a way to define the shape or
structure of an object. In this case, the `IssueOutput` interface has three
properties: */
export interface IssueOutput {
    id: number;
    issue_number: number;
    html_url: string;
}
