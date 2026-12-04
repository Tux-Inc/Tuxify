/*
SPDX-License-Identifier: MIT
File Name: 01.mobile.global.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Middleware to redirect to /app if the app is running on a mobile device

Copyright (c) 2023 Tux Inc.
*/

export default defineNuxtRouteMiddleware(async (context) => {
    const router = useRouter();
    const config = useRuntimeConfig();
    if (context.path === "/") {
        if (config.public.NUXT_IS_CAPACITOR === "true") {
            await router.push("/app");
        }
    }
});
