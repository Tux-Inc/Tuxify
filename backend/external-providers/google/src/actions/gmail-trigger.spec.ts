// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// B1: Gmail trigger (push notification -> flows of the user who linked the address).
import { of, throwError } from "rxjs";
import { ActionsService, GMAIL_RECEIVE_ACTION } from "./actions.service.js";

const push = (emailAddress: string, historyId = 1) => ({
    message: {
        data: Buffer.from(JSON.stringify({ emailAddress, historyId })).toString(
            "base64",
        ),
    },
    subscription: "projects/x/subscriptions/gmail",
});
const b64 = (text: string) => Buffer.from(text).toString("base64url");
const gmailMessage = (id: string) => ({
    id,
    snippet: "snippet",
    payload: {
        headers: [
            { name: "From", value: "Bank <bank@example.com>" },
            { name: "Subject", value: "Invoice" },
        ],
        mimeType: "multipart/alternative",
        parts: [
            {
                mimeType: "text/plain",
                body: { data: b64("Your invoice is ready") },
            },
            {
                mimeType: "text/html",
                body: { data: b64("<p>Your invoice is ready</p>") },
            },
        ],
    },
});

describe("Gmail trigger", () => {
    let published: { trigger: any; dedupId?: string }[];
    let gets: { url: string; config: any }[];
    let newestId: string | null;
    let links: Record<string, any>;
    let service: ActionsService;

    beforeEach(() => {
        published = [];
        gets = [];
        newestId = "m1";
        links = { "jane@gmail.com": { userId: 42, accessToken: "ya29" } };
        const http = {
            get: (url: string, config: any) => {
                gets.push({ url, config });
                if (url.endsWith("/messages"))
                    return of({
                        data: newestId ? { messages: [{ id: newestId }] } : {},
                    });
                return of({ data: gmailMessage(url.split("/").pop()!) });
            },
        };
        const tokens = {
            findByAccount: async (email: string) =>
                links[email.toLowerCase()] ?? null,
        };
        const nats = {
            publishTrigger: async (trigger: any, dedupId?: string) => {
                published.push({ trigger, dedupId });
            },
        };
        service = new ActionsService(nats as any, http as any, tokens as any);
    });

    it("triggers the flows of the user who linked the address, with the newest unread email", async () => {
        await service.receiveEmail(push("Jane@Gmail.com"));
        expect(published).toEqual([
            {
                trigger: {
                    userId: 42,
                    actionName: GMAIL_RECEIVE_ACTION,
                    data: {
                        from: "Bank <bank@example.com>",
                        subject: "Invoice",
                        body: "Your invoice is ready",
                    },
                },
                // a notification sent twice by Google runs the flows once
                dedupId: "gmail.42.m1",
            },
        ]);
        expect(gets[0].config.headers.Authorization).toBe("Bearer ya29");
        expect(gets[0].config.params).toEqual({
            labelIds: ["INBOX", "UNREAD"],
            maxResults: 1,
        });
    });

    it("uses the subject of the declared action (it was flows.actions.google.gmail.receive, which nobody listens to)", () => {
        expect(GMAIL_RECEIVE_ACTION).toBe(
            "provider.google.action.gmail.receive",
        );
    });

    it("does not trigger twice for the same message (label or read changes)", async () => {
        await service.receiveEmail(push("jane@gmail.com", 1));
        await service.receiveEmail(push("jane@gmail.com", 2));
        expect(published).toHaveLength(1);
        newestId = "m2";
        await service.receiveEmail(push("jane@gmail.com", 3));
        expect(published).toHaveLength(2);
    });

    it("ignores addresses that no user linked, empty inboxes and invalid payloads", async () => {
        await service.receiveEmail(push("someone@gmail.com"));
        newestId = null;
        await service.receiveEmail(push("jane@gmail.com"));
        await service.receiveEmail({ message: { data: "not-base64-json" } });
        await service.receiveEmail({} as any);
        expect(published).toHaveLength(0);
    });

    it("does not fail nor trigger when the Gmail API refuses the request", async () => {
        const http = {
            get: () => throwError(() => ({ response: { status: 401 } })),
        };
        const tokens = {
            findByAccount: async () => ({ userId: 42, accessToken: "expired" }),
        };
        const nats = {
            publishTrigger: async (trigger: any, dedupId?: string) => {
                published.push({ trigger, dedupId });
            },
        };
        const failing = new ActionsService(
            nats as any,
            http as any,
            tokens as any,
        );
        await expect(
            failing.receiveEmail(push("jane@gmail.com")),
        ).resolves.toBeUndefined();
        expect(published).toHaveLength(0);
    });

    it("falls back to the snippet when there is no text part", () => {
        expect(
            ActionsService.toReceivedEmail({
                snippet: "Hi",
                payload: { mimeType: "text/html", headers: [] },
            }),
        ).toEqual({
            from: "",
            subject: "",
            body: "Hi",
        });
    });
});
