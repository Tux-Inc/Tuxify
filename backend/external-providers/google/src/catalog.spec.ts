// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// The catalog is the manifest declared in @tuxify/common (GOOGLE_PROVIDER),
// published once to the NATS KV catalog when the service starts.
import { GOOGLE_PROVIDER, expiresInSeconds } from "@tuxify/common";

describe("Google catalog", () => {
    it("declares the Gmail trigger and the Gmail and Calendar reactions", () => {
        expect(GOOGLE_PROVIDER.actions.map((a) => a.name)).toEqual([
            "provider.google.action.gmail.receive",
        ]);
        expect(GOOGLE_PROVIDER.reactions.map((r) => r.name)).toEqual([
            "provider.google.reaction.gmail.send",
            "provider.google.reaction.calendar.event.add",
        ]);
        expect(GOOGLE_PROVIDER.webhooks).toEqual(["gmail.receive"]);
    });

    it("turns a lifetime in seconds into an expiry date", () => {
        const now = Date.UTC(2026, 0, 1);
        expect(expiresInSeconds(3599, now)).toBe(
            new Date(now + 3599_000).toISOString(),
        );
        expect(expiresInSeconds(undefined, now)).toBeNull();
        expect(expiresInSeconds("not a number", now)).toBeNull();
    });
});
