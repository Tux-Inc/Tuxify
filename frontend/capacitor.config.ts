// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Mobile application (Android, iOS). The generated site is embedded in the
 * app (webDir), as close to a native app as possible. CAPACITOR_SERVER_URL
 * (read by `cap sync`) makes the app show a remote site instead, e.g. a dev
 * server for live reload.
 */
const remoteSite = process.env.CAPACITOR_SERVER_URL;

const config: CapacitorConfig = {
    appId: "com.tuxinc.tuxify",
    appName: "Tuxify",
    // output of nuxt generate (NUXT_IS_CAPACITOR=true)
    webDir: ".output/public",
    ...(remoteSite ? { server: { url: remoteSite } } : {}),
    plugins: {
        // The embedded site runs on capacitor://localhost (iOS) or
        // https://localhost (Android): for the WebView the API is another
        // site, so the SameSite=Strict refresh cookie would never be sent.
        // Requests go through the native HTTP stack instead, with its own
        // cookie store.
        CapacitorHttp: { enabled: true },
        CapacitorCookies: { enabled: true },
    },
};

export default config;
