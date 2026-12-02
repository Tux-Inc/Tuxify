// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
    appId: "com.tuxinc.tuxify",
    appName: "Tuxify",
    webDir: "dist",
    server: {
        url: "https://tuxify.tux-inc.com",
        cleartext: true,
        androidScheme: "https",
    },
}

export default config;