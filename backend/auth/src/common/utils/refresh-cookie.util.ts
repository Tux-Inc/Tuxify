// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { FastifyReply, FastifyRequest } from "fastify";

/**
 * The refresh token only lives in this cookie: httpOnly (out of reach of
 * JavaScript), signed with COOKIE_SECRET, SameSite=Strict and scoped to the auth
 * routes that need it (/api/auth/refresh-access, /api/auth/logout). It is never
 * returned in a response body or put in a URL.
 */
export const REFRESH_COOKIE_PATH = "/api/auth";

export interface IRefreshCookieOptions {
    /** Cookie name (REFRESH_COOKIE). */
    name: string;
    /** Lifetime of the refresh token, in seconds (JWT_REFRESH_TIME). */
    maxAge: number;
    /** False only for local development over http. */
    secure: boolean;
}

export function setRefreshCookie(
    res: FastifyReply,
    options: IRefreshCookieOptions,
    refreshToken: string,
): FastifyReply {
    return res.setCookie(options.name, refreshToken, {
        httpOnly: true,
        signed: true,
        secure: options.secure,
        sameSite: "strict",
        path: REFRESH_COOKIE_PATH,
        maxAge: options.maxAge,
    });
}

export function clearRefreshCookie(
    res: FastifyReply,
    name: string,
): FastifyReply {
    return res.clearCookie(name, { path: REFRESH_COOKIE_PATH });
}

/** The refresh token of a validly signed cookie, or null. */
export function readRefreshCookie(
    req: FastifyRequest,
    name: string,
): string | null {
    const raw = req.cookies?.[name];
    if (!raw) return null;
    const cookie = req.unsignCookie(raw);
    return cookie.valid && cookie.value ? cookie.value : null;
}
