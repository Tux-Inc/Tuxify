/*
SPDX-License-Identifier: MIT
File Name: nuxt.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This is the nuxt configuration file : https://nuxt.com/docs/api/configuration/nuxt-config

Copyright (c) 2023 Tux Inc.
*/

import { existsSync, readFileSync } from "node:fs";

export default defineNuxtConfig({
    compatibilityDate: "2026-12-03",
    ssr: true,
    // routeRules: {
    //     "/_nuxt/**": {
    //         cache: {
    //             maxAge: 60 * 60 * 24 * 30 * 12,
    //         },
    //     },
    //     "/_ipx/**": {
    //         cache: {
    //             maxAge: 60 * 60 * 24 * 30 * 12,
    //         },
    //     },
    // },
    // nitro: {
    //     compressPublicAssets: true,
    // },
    runtimeConfig: {
        public: {
            API_BASE_URL: process.env.API_BASE_URL || "https://tuxify.tux-inc.com/api",
            API_AUTH_BASE_URL:
                process.env.API_AUTH_BASE_URL || "https://tuxify.tux-inc.com",
            NUXT_IS_CAPACITOR: process.env.NUXT_IS_CAPACITOR || "false",
        },
    },
    app: {
        pageTransition: { name: "page", mode: "out-in" },
        head: {
            htmlAttrs: {
                lang: "en",
            },
            viewport:
                "width=device-width, initial-scale=1, user-scalable=1, minimum-scale=1, maximum-scale=5",
        },
    },
    modules: ["@nuxt/ui", "@nuxt/image", "@nuxtjs/device"],
    // The design system page (pages/components.vue) is a development tool:
    // `nuxt dev` serves it at /components, production builds leave it out.
    $production: {
        hooks: {
            "pages:extend"(pages) {
                const index = pages.findIndex((p) => p.path === "/components");
                if (index !== -1) pages.splice(index, 1);
            },
        },
    },
    ui: {
        icons: ["heroicons", "mdi"],
    },
    // self-hosted font: no request to Google Fonts, the mobile app works offline
    css: [
        "@fontsource-variable/dm-sans/wght.css",
        "@fontsource-variable/dm-sans/wght-italic.css",
        "~/assets/css/main.css",
    ],
    // Icons bundled into the site (used names found in the sources): no call to
    // the Iconify API at runtime, so no third-party request and the mobile app
    // shows its icons offline.
    icon: {
        // only bundled icons: nothing is fetched at runtime
        provider: "none",
        serverBundle: "local",
        fallbackToApi: false,
        clientBundle: {
            scan: true,
            // used in the locales (not scanned)
            icons: [
                "heroicons:envelope",
                "heroicons:globe-alt",
                "mdi:github",
                "mdi:linkedin",
                "mdi:twitter",
                // used inside the Nuxt UI components (loading, close, select...)
                "heroicons:arrow-path-20-solid",
                "heroicons:arrows-up-down-20-solid",
                "heroicons:bars-arrow-down-20-solid",
                "heroicons:bars-arrow-up-20-solid",
                "heroicons:check-20-solid",
                "heroicons:chevron-double-left-20-solid",
                "heroicons:chevron-double-right-20-solid",
                "heroicons:chevron-down",
                "heroicons:chevron-down-20-solid",
                "heroicons:chevron-left-20-solid",
                "heroicons:chevron-right-20-solid",
                "heroicons:circle-stack-20-solid",
                "heroicons:magnifying-glass-20-solid",
                "heroicons:minus-20-solid",
                "heroicons:x-mark-20-solid",
            ],
            sizeLimitKb: 512,
        },
    },
    devtools: {
        enabled: false,
    },
    devServer: {
        port: 8080,
    },
    postcss: {
        plugins: {
            tailwindcss: {},
            autoprefixer: {},
        },
    },
    vite: {
        vue: {
            script: {
                fs: {
                    fileExists(file: string) {
                        return existsSync(file);
                    },
                    readFile(file: string) {
                        return readFileSync(file, "utf-8");
                    },
                },
            },
        },
    },
});
