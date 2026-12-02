// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// The catalog (actions and reactions) is static: published once at start and on
// request, instead of every 5 seconds by three timers.
import { expiresInSeconds } from "@tuxify/common";
import { GoogleController } from "./google.controller.js";
import { GOOGLE_ACTIONS } from "./actions/actions.controller.js";
import { GOOGLE_REACTIONS } from "./reactions/reactions.controller.js";

describe("Google catalog", () => {
    it("is published at start and when the providers service asks for it", () => {
        vi.useFakeTimers();
        const emitted: { pattern: string; data: any }[] = [];
        const controller = new GoogleController(
            {} as any,
            {
                emit: (pattern: string, data: any) =>
                    emitted.push({ pattern, data }),
            } as any,
        );
        controller.onApplicationBootstrap();
        vi.advanceTimersByTime(60_000); // no more periodic heartbeat
        controller.publishCatalog();
        expect(emitted).toHaveLength(2);
        expect(emitted[0].pattern).toBe("heartbeat.providers.google");
        expect(emitted[0].data).toMatchObject({
            name: "google",
            actions: GOOGLE_ACTIONS,
            reactions: GOOGLE_REACTIONS,
        });
        expect(GOOGLE_ACTIONS.map((a) => a.name)).toEqual([
            "provider.google.action.gmail.receive",
        ]);
        expect(GOOGLE_REACTIONS.map((r) => r.name)).toEqual([
            "provider.google.reaction.gmail.send",
            "provider.google.reaction.calendar.event.add",
        ]);
        vi.useRealTimers();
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
