/*
SPDX-License-Identifier: MIT
File Name: i18n.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: i18n plugin for NuxtJS

Copyright (c) 2023 Tux Inc.
*/

import en from "~/locales/en.json";
import fr from "~/locales/fr.json";
import { createI18n } from "vue-i18n";

/* The code `export default defineNuxtPlugin(({ vueApp }) => { ... })` is
exporting a NuxtJS plugin. */
export default defineNuxtPlugin(({ vueApp }) => {
    const i18n = createI18n({
        legacy: false,
        globalInjection: true,
        warnHtmlMessage: false,
        locale: "en",
        messages: {
            en,
            fr,
        },
    });
    vueApp.use(i18n);
});
