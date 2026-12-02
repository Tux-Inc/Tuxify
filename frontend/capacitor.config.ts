// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Mobile application (Android, iOS).
 *
 * CAPACITOR_SERVER_URL (read by `cap sync`): the app shows that site
 * (default: the production site). Set it to an empty string to embed the
 * generated site in the app instead (webDir), as recommended for the App
 * Store: the choice is pending, see the mobile pipeline notes.
 */
const remoteSite =
    process.env.CAPACITOR_SERVER_URL ?? "https://tuxify.tux-inc.com";

const config: CapacitorConfig = {
    appId: "com.tuxinc.tuxify",
    appName: "Tuxify",
    // output of nuxt generate (NUXT_IS_CAPACITOR=true)
    webDir: ".output/public",
    ...(remoteSite ? { server: { url: remoteSite } } : {}),
};

export default config;
