<!--
SPDX-License-Identifier: MIT
File Name: AppSidebar.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Component for app sidebar

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import { useI18n } from "vue-i18n";

const i18n = useI18n();
const { $event } = useNuxtApp();

const sendEvent = (event: string) => $event(event);
</script>

<template>
    <div
        class="fixed w-[--sidebar-width] top-[--header-height] z-50 border-r border-gray-200 dark:border-gray-800 h-[calc(100vh-var(--header-height))] bg-gray-50/75 dark:bg-base-dark/75 dark:bg-opacity-60 backdrop-blur"
    >
        <div class="flex flex-col items-start justify-between h-full px-6 py-2">
            <div class="flex flex-col items-start justify-start gap-2 w-full">
                <UButton
                    size="lg"
                    icon="i-heroicons-plus"
                    @click="sendEvent('app:newFlow')"
                    color="primary"
                    variant="solid"
                    :label="i18n.t('app.sidebar.newFlow')"
                />
                <UButton
                    to="/app"
                    size="lg"
                    icon="i-heroicons-home"
                    color="gray"
                    variant="ghost"
                    :label="i18n.t('app.sidebar.home')"
                />
                <UButton
                    to="/app/flows"
                    size="lg"
                    icon="i-heroicons-link"
                    color="gray"
                    variant="ghost"
                    :label="i18n.t('app.sidebar.flows')"
                />
                <UButton
                    to="/app/services"
                    size="lg"
                    icon="i-heroicons-globe-europe-africa"
                    color="gray"
                    variant="ghost"
                    :label="i18n.t('app.sidebar.services')"
                />
            </div>
            <div class="flex flex-col items-start justify-center gap-4 w-full">
                <UButton
                    to="/app/settings"
                    size="lg"
                    icon="i-heroicons-cog-8-tooth"
                    color="gray"
                    variant="ghost"
                    :label="i18n.t('app.sidebar.settings')"
                />
            </div>
        </div>
    </div>
</template>
