/*
SPDX-License-Identifier: MIT
File Name: added-provider.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for added provider
Copyright (c) 2023 Tux Inc.
*/

/* The `export interface IssueOutput` is defining a TypeScript interface named
`IssueOutput`. An interface in TypeScript is a way to define the shape or
structure of an object. In this case, the `IssueOutput` interface has three
properties: */
export interface IssueOutput {
    id: number;
    issue_number: number;
    html_url: string;
}
