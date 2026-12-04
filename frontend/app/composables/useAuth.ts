// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { User } from "~/types/IUser";

interface AuthResponse {
    user: User;
    accessToken: string;
}

/**
 * Not a secret: only tells the app that a session may exist, so that anonymous
 * visitors do not trigger a refresh request on every page load. The refresh token
 * itself is in an httpOnly cookie set by the auth API, out of reach of JavaScript.
 */
const SESSION_HINT_COOKIE = "tuxify_session";
const SESSION_HINT_MAX_AGE = 7 * 24 * 60 * 60;

let pendingRefresh: Promise<boolean> | null = null;

/**
 * Session of the current user. The access token and the user are kept in memory
 * only (lost on reload, restored with `refresh()` from the refresh cookie).
 */
export const useAuth = () => {
    const config = useRuntimeConfig();
    const accessToken = useState<string | null>("auth:accessToken", () => null);
    const user = useState<User | null>("auth:user", () => null);
    const sessionHint = useCookie<string | null>(SESSION_HINT_COOKIE, {
        maxAge: SESSION_HINT_MAX_AGE,
        sameSite: "lax",
    });

    const authUrl = (path: string) =>
        `${config.public.API_AUTH_BASE_URL}/api/auth${path}`;

    function setSession(response: AuthResponse) {
        accessToken.value = response.accessToken;
        user.value = response.user;
        sessionHint.value = "1";
    }

    function clearSession() {
        accessToken.value = null;
        user.value = null;
        sessionHint.value = null;
    }

    async function signIn(emailOrUsername: string, password: string) {
        const response = await $fetch<AuthResponse>(authUrl("/sign-in"), {
            method: "POST",
            body: { emailOrUsername, password },
            credentials: "include",
        });
        setSession(response);
    }

    /** Gets a new access token from the refresh cookie (one request at a time). */
    function refresh(): Promise<boolean> {
        pendingRefresh ??= $fetch<AuthResponse>(authUrl("/refresh-access"), {
            method: "POST",
            credentials: "include",
        })
            .then((response) => {
                setSession(response);
                return true;
            })
            .catch(() => {
                clearSession();
                return false;
            })
            .finally(() => {
                pendingRefresh = null;
            });
        return pendingRefresh;
    }

    /** Restores the session after a reload, if the session hint says there may be one. */
    async function restore(): Promise<boolean> {
        if (accessToken.value) return true;
        if (!sessionHint.value) return false;
        return refresh();
    }

    /** Revokes the refresh token on the server, then forgets the session. */
    async function signOut() {
        try {
            if (accessToken.value) {
                await $fetch(authUrl("/logout"), {
                    method: "POST",
                    credentials: "include",
                    headers: { Authorization: `Bearer ${accessToken.value}` },
                });
            }
        } catch {
            // the local session is cleared anyway
        } finally {
            clearSession();
        }
    }

    /**
     * Deletes the account (password, or the email typed again for an account
     * created with an external provider), then forgets the session. The other
     * services delete its flows and linked services.
     */
    async function deleteAccount(confirmation: {
        password?: string;
        email?: string;
    }) {
        await $fetch(`${config.public.API_AUTH_BASE_URL}/api/users`, {
            method: "DELETE",
            body: confirmation,
            credentials: "include",
            headers: { Authorization: `Bearer ${accessToken.value}` },
        });
        clearSession();
    }

    return {
        accessToken: readonly(accessToken),
        user: readonly(user),
        isLoggedIn: computed(() => accessToken.value !== null),
        signIn,
        refresh,
        restore,
        signOut,
        deleteAccount,
    };
};
