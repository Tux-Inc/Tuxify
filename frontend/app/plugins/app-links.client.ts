/*
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: Links that open the mobile app (App Links / Universal Links)
*/

import { App } from "@capacitor/app";

/**
 * The app opens on https://<site>/oauth/app?code=... at the end of an OAuth
 * sign-in (see useNativeOAuth): finish it and go to the app.
 */
export default defineNuxtPlugin(() => {
    const oauth = useNativeOAuth();
    if (!oauth.isNative()) return;

    void App.addListener("appUrlOpen", async ({ url }) => {
        const link = new URL(url);
        if (!link.pathname.startsWith("/oauth/app")) return;
        const toast = useToast();
        if (await oauth.finish(link)) {
            toast.add({
                color: "success",
                icon: "i-heroicons-check-circle",
                title: "Success",
                description: "You are now logged in",
            });
            await navigateTo("/app");
        } else {
            toast.add({
                color: "error",
                icon: "i-heroicons-exclamation-triangle",
                title: "Error",
                description: "The login failed, please try again",
            });
            await navigateTo("/auth/sign-in");
        }
    });
});
