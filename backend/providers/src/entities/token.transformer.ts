// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { ValueTransformer } from "typeorm";
import {
    decryptSecret,
    encryptSecret,
    parseEncryptionKey,
} from "@tuxify/common";

/**
 * Encrypts the provider tokens before they are written to the database and
 * decrypts them when read (AES-256-GCM, key in TOKENS_ENCRYPTION_KEY). Without a
 * valid key nothing is written: linking a provider fails instead of storing the
 * tokens in clear.
 */
const key = () =>
    parseEncryptionKey(
        process.env.TOKENS_ENCRYPTION_KEY,
        "TOKENS_ENCRYPTION_KEY",
    );

export const encryptedToken: ValueTransformer = {
    to: (value: string | null | undefined): string | null =>
        value === null || value === undefined
            ? null
            : encryptSecret(value, key()),
    from: (value: string | null): string | null =>
        value === null ? null : decryptSecret(value, key()),
};
