<!--
SPDX-License-Identifier: MIT
File Name: ProfileCard.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the profile card component

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import md5 from "md5";
import { useI18n } from "vue-i18n";

const props = defineProps({
    displayTitle: {
        type: Boolean,
        default: false,
    },
});

const { user } = useAuth();

const i18n = useI18n();

function getUserImage() {
    try {
        return `https://www.gravatar.com/avatar/${md5(
            user.value!.email.trim().toLowerCase(),
        )}`;
    } catch (error) {
        return "https://www.gravatar.com/avatar/feur";
    }
}

function getUserAlt() {
    try {
        return user.value!.name + " avatar";
    } catch (error) {
        return "User";
    }
}
</script>

<template>
    <span
        v-if="displayTitle"
        class="text-dark dark:text-light font-bold text-2xl"
    >
        {{ i18n.t("app.settings.profile.title") }}
    </span>
    <!-- The session only exists in the browser: the pre-rendered HTML shows a
    placeholder, the user is rendered after hydration (no mismatch). -->
    <ClientOnly>
        <h1
            class="flex justify-center text-center p-5 text-dark dark:text-light font-bold text-2xl"
        >
            Welcome back {{ user?.name }} !
        </h1>
        <div class="justify-center items-center grid grid-cols-1 p-5">
            <div class="flex justify-center items-center">
                <NuxtImg
                    quality="100"
                    format="png"
                    :src="getUserImage()"
                    :alt="getUserAlt()"
                    class="w-16 h-16 rounded-full"
                />
            </div>
            <div class="flex justify-center flex-col">
                <span
                    class="flex justify-center text-dark dark:text-light font-bold text-xl"
                >
                    {{ user?.name }}
                </span>
                <span class="flex justify-center text-dark dark:text-light">
                    {{ user?.email }}
                </span>
            </div>
        </div>
        <template #fallback>
            <div class="flex justify-center p-5">
                <USkeleton class="h-8 w-72" />
            </div>
            <div class="flex flex-col items-center gap-2 p-5">
                <USkeleton class="w-16 h-16" :ui="{ rounded: 'rounded-full' }" />
                <USkeleton class="h-6 w-32" />
                <USkeleton class="h-5 w-48" />
            </div>
        </template>
    </ClientOnly>
</template>

<style scoped></style>
