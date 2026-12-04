/*
 * SPDX-License-Identifier: MIT
 * File Name: issue-comment-reaction-input.dto.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

/* The code is defining an interface called `IssueCommentReactionInput`. An
interface in TypeScript is a way to define the structure of an object. */
export interface IssueCommentReactionInput {
    owner: string;
    repo: string;
    comment_id: number;
    content: string;
}
