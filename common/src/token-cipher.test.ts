// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "crypto";
import {
    decryptSecret,
    encryptSecret,
    parseEncryptionKey,
} from "./token-cipher.js";

const key = randomBytes(32);

test("a secret survives a round trip and is not stored in clear", () => {
    const token = "ya29.a0AfH6SMB-access-token";
    const encrypted = encryptSecret(token, key);
    assert.ok(encrypted.startsWith("v1."));
    assert.ok(!encrypted.includes(token));
    assert.equal(decryptSecret(encrypted, key), token);
});

test("the same secret gives a different value each time", () => {
    assert.notEqual(encryptSecret("same", key), encryptSecret("same", key));
});

test("a value encrypted with another key, altered, or in clear is rejected", () => {
    const encrypted = encryptSecret("token", key);
    assert.throws(() => decryptSecret(encrypted, randomBytes(32)));
    const parts = encrypted.split(".");
    const flipped = Buffer.from(parts[3], "base64url");
    flipped[0] ^= 1;
    assert.throws(() =>
        decryptSecret(
            [parts[0], parts[1], parts[2], flipped.toString("base64url")].join(
                ".",
            ),
            key,
        ),
    );
    assert.throws(() => decryptSecret("plain-access-token", key));
});

test("the key must be 32 bytes, base64-encoded", () => {
    assert.equal(parseEncryptionKey(key.toString("base64")).length, 32);
    assert.throws(() => parseEncryptionKey(undefined), /not set/);
    assert.throws(() => parseEncryptionKey(""), /not set/);
    assert.throws(
        () => parseEncryptionKey(randomBytes(16).toString("base64")),
        /32 bytes/,
    );
});
