/*
SPDX-License-Identifier: MIT
File Name: app.config.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Configuration file for the frontend

Copyright (c) 2023 Tux Inc.
*/

export default defineAppConfig({
    ui: {
        // the colors the site had with Nuxt UI 2 (purple, cool gray)
        colors: {
            primary: "purple",
            neutral: "gray",
        },
        // fields take the full width, as with Nuxt UI 2 (inline in Nuxt UI 4)
        input: { slots: { root: "w-full" } },
        textarea: { slots: { root: "w-full" } },
        select: { slots: { base: "w-full" } },
        // Heroicons, as with Nuxt UI 2 (Nuxt UI 4 defaults to Lucide); they
        // are bundled for offline use (nuxt.config.ts, icon.clientBundle)
        icons: {
            arrowDown: "i-heroicons-arrow-down-20-solid",
            arrowLeft: "i-heroicons-arrow-left-20-solid",
            arrowRight: "i-heroicons-arrow-right-20-solid",
            arrowUp: "i-heroicons-arrow-up-20-solid",
            caution: "i-heroicons-exclamation-circle-20-solid",
            check: "i-heroicons-check-20-solid",
            chevronDoubleLeft: "i-heroicons-chevron-double-left-20-solid",
            chevronDoubleRight: "i-heroicons-chevron-double-right-20-solid",
            chevronDown: "i-heroicons-chevron-down-20-solid",
            chevronLeft: "i-heroicons-chevron-left-20-solid",
            chevronRight: "i-heroicons-chevron-right-20-solid",
            chevronUp: "i-heroicons-chevron-up-20-solid",
            close: "i-heroicons-x-mark-20-solid",
            copy: "i-heroicons-clipboard-document-20-solid",
            copyCheck: "i-heroicons-clipboard-document-check-20-solid",
            dark: "i-heroicons-moon-20-solid",
            ellipsis: "i-heroicons-ellipsis-horizontal-20-solid",
            error: "i-heroicons-x-circle-20-solid",
            external: "i-heroicons-arrow-up-right-20-solid",
            eye: "i-heroicons-eye-20-solid",
            eyeOff: "i-heroicons-eye-slash-20-solid",
            info: "i-heroicons-information-circle-20-solid",
            light: "i-heroicons-sun-20-solid",
            loading: "i-heroicons-arrow-path-20-solid",
            menu: "i-heroicons-bars-3-20-solid",
            minus: "i-heroicons-minus-20-solid",
            plus: "i-heroicons-plus-20-solid",
            search: "i-heroicons-magnifying-glass-20-solid",
            success: "i-heroicons-check-circle-20-solid",
            system: "i-heroicons-computer-desktop-20-solid",
            trash: "i-heroicons-trash-20-solid",
            warning: "i-heroicons-exclamation-triangle-20-solid",
        },
    },
});
