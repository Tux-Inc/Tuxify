// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import { USER_DELETED, userIdOfDeletedEvent } from "./users.js";

test("user.deleted events only carry a positive integer user id", () => {
    assert.equal(USER_DELETED, "user.deleted");
    assert.equal(userIdOfDeletedEvent({ userId: 42 }), 42);
    for (const event of [
        {},
        null,
        { userId: 0 },
        { userId: -1 },
        { userId: 1.5 },
        { userId: "42" },
        { userId: { $gt: 0 } },
    ]) {
        assert.equal(userIdOfDeletedEvent(event), undefined);
    }
});
