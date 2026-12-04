/*
SPDX-License-Identifier: MIT
File Name: added-provider.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for added provider
Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IssueCommentOutput`. An interface in
TypeScript is a way to define the structure of an object. */
export interface IssueCommentOutput {
    comment_id: number;
    html_url: string;
}
