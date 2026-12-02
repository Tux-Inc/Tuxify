// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/**
 * Restores the session (access token in memory) from the refresh cookie after a
 * reload, then protects /app and sends signed-in users away from /auth.
 * Client only: the site is pre-rendered, sessions only exist in the browser.
 */
export default defineNuxtRouteMiddleware(async (to) => {
    if (import.meta.server) return;
    const isLoggedIn = await useAuth().restore();
    if (to.path.startsWith("/app") && !isLoggedIn) {
        return navigateTo("/auth/sign-in");
    }
    if (to.path.startsWith("/auth") && isLoggedIn) {
        return navigateTo("/app");
    }
});
