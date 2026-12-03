<!--
SPDX-License-Identifier: MIT
File Name: IntegrationList.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the integration list component

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { IIntegrationList } from "~/types/IIntegrationList";

const props = withDefaults(defineProps<IIntegrationList>(), {
    title: "",
    description: "",
    icon: "",
    alt: "",
});
</script>

<template>
    <UCard class="h-full">
        <div class="my-4">
            <NuxtImg
                :src="icon"
                :alt="alt"
                class="w-10 h-10 mx-auto text-primary"
            />
        </div>
        <span class="text-4xl text-center font-bold text-primary">
            {{ title }}
        </span>

        <p
            class="mt-2 text-lg text-center tracking-tight text-gray-600 dark:text-gray-300"
        >
            {{ description }}
        </p>
    </UCard>
</template>
