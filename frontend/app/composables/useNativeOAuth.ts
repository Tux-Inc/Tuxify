/*
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: OAuth sign-in from the mobile app (system browser, PKCE)
*/

import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";

/** Where the PKCE verifier waits while the system browser is open. */
const VERIFIER_KEY = "tuxify:oauth-verifier";

const base64url = (bytes: Uint8Array) =>
    btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

/**
 * In the app, the provider pages open in the system browser (Google refuses
 * embedded WebViews), which does not share its cookies with the app. The
 * auth service then sends the app a one-time code through the App Link /
 * Universal Link /oauth/app; the app exchanges it, with the PKCE verifier only
 * it knows, for its refresh cookie (see backend/auth/README.md).
 */
export const useNativeOAuth = () => {
    const config = useRuntimeConfig();
    const auth = useAuth();
    const authUrl = (path: string) =>
        `${config.public.API_AUTH_BASE_URL}/api/auth/ext${path}`;

    const isNative = () => Capacitor.isNativePlatform();

    /** Opens the provider page in the system browser. */
    async function start(provider: string): Promise<void> {
        const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
        const digest = await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(verifier),
        );
        const challenge = base64url(new Uint8Array(digest));
        localStorage.setItem(VERIFIER_KEY, verifier);
        await Browser.open({
            url: `${authUrl(`/${provider}`)}?client=app&code_challenge=${challenge}&code_challenge_method=S256`,
        });
    }

    /** Back from the browser with ?code=: exchange it, then restore the session. */
    async function finish(url: URL): Promise<boolean> {
        const code = url.searchParams.get("code");
        const verifier = localStorage.getItem(VERIFIER_KEY);
        localStorage.removeItem(VERIFIER_KEY);
        await Browser.close().catch(() => undefined); // already closed on Android
        if (!code || !verifier) return false;
        try {
            await $fetch(authUrl("/exchange"), {
                method: "POST",
                body: { code, code_verifier: verifier },
                credentials: "include",
            });
        } catch {
            return false;
        }
        return auth.refresh();
    }

    return { isNative, start, finish };
};
