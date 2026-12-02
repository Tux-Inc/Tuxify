/*
SPDX-License-Identifier: MIT
File Name: added-provider.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for added provider
Copyright (c) 2023 Tux Inc.
*/

/* The `export interface IssueCloseInput` is defining a TypeScript interface
called `IssueCloseInput`. This interface specifies the structure of an object
that is used as input for closing an issue in a repository. It has three
properties: */
export interface IssueCloseInput {
    owner: string;
    repo: string;
    issue_number: number;
}
