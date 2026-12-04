/*
 * SPDX-License-Identifier: MIT
 * File Name: issue-comment-reaction-delete-input.dto.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

/* The code is defining an interface named `IssueCommentReactionDeleteInput`. This
interface specifies the structure of an object that is used as input for
deleting a reaction on a comment in a GitHub repository. */
export interface IssueCommentReactionDeleteInput {
    owner: string;
    repo: string;
    comment_id: number;
    reaction_id: number;
}
