/*
 * SPDX-License-Identifier: MIT
 * File Name: reactions.controller.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { Observable } from "rxjs";
import { Controller } from "@nestjs/common";
import { IssueInput } from "../dtos/issue-input.dto.js";
import { ReactionsService } from "./reactions.service.js";
import { IssueOutput } from "../dtos/issue-output.dto.js";
import { CommonReactionInput } from "@tuxify/common";
import { IssueOpenInput } from "../dtos/issue-open-input.dto.js";
import { IssueCloseInput } from "../dtos/issue-close-input.dto.js";
import { BranchMergeInput } from "../dtos/branch-merge-input.dto.js";
import { BranchMergeOutput } from "../dtos/branch-merge-output.dto.js";
import { IssueCommentInput } from "../dtos/issue-comment-input.dto.js";
import { IssueCommentOutput } from "../dtos/issue-comment-output.dto.js";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { IssueCommentReactionInput } from "../dtos/issue-comment-reaction-input.dto.js";
import { IssueCommentReactionDeleteInput } from "../dtos/issue-comment-reaction-delete-input.dto.js";

/* The ReactionsController class is a TypeScript controller that handles various
reactions related to GitHub issues and comments. */
@Controller("reactions")
export class ReactionsController {
    /**
     * The constructor function periodically emits a list of available reactions to
     * a NATS client.
     * @param {ReactionsService} reactionsService - The `reactionsService` parameter
     * is of type `ReactionsService`. It is a service that provides functionality
     * related to reactions.
     */
    constructor(public readonly reactionsService: ReactionsService) {}

    @MessagePattern("provider.github.reaction.issue.create")
    createIssue(
        @Payload() input: CommonReactionInput<IssueInput>,
    ): Observable<IssueOutput> {
        return this.reactionsService.createIssue(input);
    }

    @MessagePattern("provider.github.reaction.issue.comment.create")
    createIssueComment(
        @Payload() input: CommonReactionInput<IssueCommentInput>,
    ): Observable<IssueCommentOutput> {
        return this.reactionsService.createIssueComment(input);
    }

    @MessagePattern("provider.github.reaction.issue.close")
    closeIssue(
        @Payload() input: CommonReactionInput<IssueCloseInput>,
    ): Observable<any> {
        return this.reactionsService.closeIssue(input);
    }

    @MessagePattern("provider.github.reaction.issue.open")
    openIssue(
        @Payload() input: CommonReactionInput<IssueOpenInput>,
    ): Observable<any> {
        return this.reactionsService.openIssue(input);
    }

    @MessagePattern("provider.github.reaction.issue.comment.reaction.create")
    createIssueCommentReaction(
        @Payload() input: CommonReactionInput<IssueCommentReactionInput>,
    ): Observable<any> {
        return this.reactionsService.createIssueCommentReaction(input);
    }

    @MessagePattern("provider.github.reaction.issue.comment.reaction.delete")
    deleteIssueCommentReaction(
        @Payload() input: CommonReactionInput<IssueCommentReactionDeleteInput>,
    ): Observable<any> {
        return this.reactionsService.deleteIssueCommentReaction(input);
    }

    @MessagePattern("provider.github.reaction.branch.merge")
    mergeBranch(
        @Payload() input: CommonReactionInput<BranchMergeInput>,
    ): Observable<BranchMergeOutput> {
        return this.reactionsService.mergeBranch(input);
    }
}
