/*
SPDX-License-Identifier: MIT
File Name: 02.auth.global.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Middleware to redirect to /auth/sign-in if the user is not logged in

Copyright (c) 2023 Tux Inc.
*/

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
