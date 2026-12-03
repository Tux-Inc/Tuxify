<!--
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: End of an OAuth sign-in started in the mobile app. This address
opens the app (App Link / Universal Link); this page only shows when it opens
in a browser instead (app not installed, link opened elsewhere).
-->

<script setup lang="ts">
import { useI18n } from "vue-i18n";

definePageMeta({ layout: "default" });

const i18n = useI18n();
</script>

<template>
    <div
        class="h-screen w-full flex flex-col gap-4 items-center justify-center px-6 text-center"
    >
        <Head>
            <Title>{{ i18n.t("auth.appLink.title") }}</Title>
        </Head>
        <UIcon name="i-heroicons-device-phone-mobile" class="text-5xl" />
        <h1 class="text-2xl font-bold">{{ i18n.t("auth.appLink.title") }}</h1>
        <p class="max-w-md text-gray-600 dark:text-gray-400">
            {{ i18n.t("auth.appLink.description") }}
        </p>
        <UButton to="/auth/sign-in" :label="i18n.t('auth.appLink.signIn')" />
    </div>
</template>
