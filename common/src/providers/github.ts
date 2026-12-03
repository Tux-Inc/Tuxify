// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { defineProvider } from "./define-provider.js";

/** Manifest of the github provider: its catalog, as shown in the flow editor. */
export const GITHUB_PROVIDER = defineProvider({
    name: "github",
    title: "Github",
    image: "https://upload.wikimedia.org/wikipedia/commons/9/91/Octicons-mark-github.svg",
    description: "Github is a place for developer to share and discover code",
    actions: [
        {
            name: "provider.github.action.issue.create",
            type: "action",
            title: "Issue created",
            description: "Trigger when a new issue is created",
            inputs: [
                {
                    name: "repository",
                    title: "Repository",
                    placeholder: "owner/repository",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "issueNumber",
                    title: "Issue number",
                },
                {
                    name: "title",
                    title: "Title",
                },
                {
                    name: "body",
                    title: "Body",
                },
            ],
        },
    ],
    reactions: [
        {
            name: "provider.github.reaction.issue.create",
            type: "reaction",
            title: "Create an issue",
            description: "Create a new issue on specified repository",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repository",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "title",
                    title: "Title",
                    placeholder: "Example issue title",
                    required: true,
                },
                {
                    name: "body",
                    title: "Body",
                    placeholder: "Example issue body...",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "id",
                    title: "Issue ID",
                },
                {
                    name: "issue_number",
                    title: "Issue number",
                },
                {
                    name: "html_url",
                    title: "Issue URL",
                },
            ],
        },
        {
            name: "provider.github.reaction.issue.comment.create",
            type: "reaction",
            title: "Create an issue comment",
            description: "Create a new comment on specified issue",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repository",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "issue_number",
                    title: "Issue number",
                    placeholder: "1",
                    required: true,
                },
                {
                    name: "body",
                    title: "Body",
                    placeholder: "Example comment body...",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "comment_id",
                    title: "Comment ID",
                },
                {
                    name: "html_url",
                    title: "Comment URL",
                },
            ],
        },
        {
            name: "provider.github.reaction.issue.close",
            type: "reaction",
            title: "Close an issue",
            description: "Close specified issue",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repo",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "issue_number",
                    title: "Issue number",
                    placeholder: "1",
                    required: true,
                },
            ],
            outputs: [],
        },
        {
            name: "provider.github.reaction.issue.open",
            type: "reaction",
            title: "Open issue",
            description: "Open an closed specified issue",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repo",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "issue_number",
                    title: "Issue number",
                    placeholder: "1",
                    required: true,
                },
            ],
            outputs: [],
        },
        {
            name: "provider.github.reaction.issue.comment.reaction.create",
            type: "reaction",
            title: "Create an issue comment reaction",
            description: "Create a new reaction on specified issue comment",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repo",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "comment_id",
                    title: "Comment ID",
                    placeholder: "1",
                    required: true,
                },
                {
                    name: "content",
                    title: "Reaction",
                    placeholder:
                        "+1/-1/laugh/confused/heart/hooray/rocket/eyes",
                    required: true,
                },
            ],
            outputs: [
                {
                    name: "reaction_id",
                    title: "Reaction ID",
                },
            ],
        },
        {
            name: "provider.github.reaction.issue.comment.reaction.delete",
            type: "reaction",
            title: "Delete an issue comment reaction",
            description: "Delete specified reaction on specified issue comment",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repo",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "comment_id",
                    title: "Comment ID",
                    placeholder: "1",
                    required: true,
                },
                {
                    name: "reaction_id",
                    title: "Reaction ID",
                    placeholder: "1",
                    required: true,
                },
            ],
            outputs: [],
        },
        {
            name: "provider.github.reaction.branch.merge",
            type: "reaction",
            title: "Merge branch",
            description: "Merge specified branch into specified branch",
            inputs: [
                {
                    name: "owner",
                    title: "Owner",
                    placeholder: "owner",
                    required: true,
                },
                {
                    name: "repo",
                    title: "Repository",
                    placeholder: "repository",
                    required: true,
                },
                {
                    name: "base",
                    title: "Base branch",
                    placeholder: "master",
                    required: true,
                },
                {
                    name: "head",
                    title: "Head branch",
                    placeholder: "develop",
                    required: true,
                },
                {
                    name: "commit_message",
                    title: "Commit message",
                    placeholder: "Merge branch 'develop' into 'master'",
                    required: false,
                },
            ],
            outputs: [
                {
                    name: "sha",
                    title: "SHA",
                },
                {
                    name: "html_url",
                    title: "Merge URL",
                },
            ],
        },
    ],
    webhooks: [],
});
