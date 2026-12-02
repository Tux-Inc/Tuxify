// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import { kvKey } from "./kv.js";

test("kvKey turns any string into a valid NATS KV key, without collisions", () => {
    const keys = [
        "auth::blacklist:1:5f0c…",
        "default:a/b c",
        "",
        "é",
        "default:a/b_c",
    ].map(kvKey);
    for (const key of keys.filter(Boolean)) {
        assert.match(key, /^[-\w=]+$/);
    }
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(
        Buffer.from(kvKey("user:42"), "base64url").toString(),
        "user:42",
    );
});
