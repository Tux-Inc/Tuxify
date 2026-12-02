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
            API_BASE_URL: process.env.API_BASE_URL || "https://api.tuxify.fr",
            API_AUTH_BASE_URL:
                process.env.API_AUTH_BASE_URL || "https://auth.api.tuxify.fr",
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
    ui: {
        icons: ["heroicons", "mdi"],
    },
    css: ["~/assets/css/main.css"],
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
