// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

/**
 * Authenticated encryption (AES-256-GCM) of secrets stored in a database, such as
 * the OAuth tokens of the providers. Format: `v1.<iv>.<tag>.<ciphertext>` (base64url).
 * The key is 32 bytes, given base64-encoded (e.g. `openssl rand -base64 32`).
 */
const VERSION = "v1";
const ALGORITHM = "aes-256-gcm";

/** Decodes a base64 key, or throws when it is missing or not 32 bytes long. */
export function parseEncryptionKey(
    base64Key: string | undefined,
    name = "encryption key",
): Buffer {
    if (!base64Key) throw new Error(`${name} is not set`);
    const key = Buffer.from(base64Key, "base64");
    if (key.length !== 32) {
        throw new Error(
            `${name} must be 32 bytes, base64-encoded (openssl rand -base64 32)`,
        );
    }
    return key;
}

export function encryptSecret(plaintext: string, key: Buffer): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const ciphertext = Buffer.concat([
        cipher.update(plaintext, "utf8"),
        cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return [VERSION, iv, tag, ciphertext]
        .map((part) =>
            typeof part === "string" ? part : part.toString("base64url"),
        )
        .join(".");
}

/** Throws when the value was not produced by encryptSecret with this key, or was altered. */
export function decryptSecret(payload: string, key: Buffer): string {
    const parts = payload.split(".");
    if (parts.length !== 4 || parts[0] !== VERSION)
        throw new Error("Not an encrypted value");
    const [, iv, tag, ciphertext] = parts.map((part) =>
        Buffer.from(part, "base64url"),
    );
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
    ]).toString("utf8");
}
