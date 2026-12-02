/*
SPDX-License-Identifier: MIT
File Name: added-provider.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for added provider
Copyright (c) 2023 Tux Inc.
*/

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
