<!--
SPDX-License-Identifier: MIT
File Name: HomeEmptyList.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Component for home empty list

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
const { $event } = useNuxtApp();

const sendEvent = (event: string) => $event(event);
</script>

<template>
    <UContainer
        class="flex flex-wrap w-full items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-8"
    >
        <div class="flex flex-col items-center justify-center">
            <UIcon
                name="i-heroicons-archive-box"
                class="text-base-dark dark:text-base-light font-bold text-6xl"
            />
            <span
                class="text-base-dark dark:text-base-light font-bold text-2xl mt-2"
            >
                Uh oh, you don't have any flows yet !
            </span>
            <span class="text-gray-500 dark:text-gray-400 text-lg">
                Create a new flow to get started
            </span>
        </div>
    </UContainer>
</template>
