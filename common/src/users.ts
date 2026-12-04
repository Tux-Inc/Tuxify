// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/**
 * Emitted by auth (NATS event) once an account is deleted: every service
 * deletes the data of that user (flows, linked services and their tokens).
 */
export const USER_DELETED = "user.deleted";

export interface UserDeletedEvent {
    userId: number;
}

/** A valid user id of a user.deleted event (a positive integer). */
export function userIdOfDeletedEvent(event: unknown): number | undefined {
    const userId = (event as Partial<UserDeletedEvent> | null)?.userId;
    return Number.isInteger(userId) && (userId as number) > 0
        ? (userId as number)
        : undefined;
}
