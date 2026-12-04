<!--
SPDX-License-Identifier: MIT
File Name: components.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Design system page listing the UI components, only served by `nuxt dev`

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
definePageMeta({
    layout: "navigation",
});
</script>

<template>
    <div>
        <div class="flex items-center justify-start gap-4 mb-16">
            <h1 class="text-3xl font-bold text-dark dark:text-light">
                Design System - Components
            </h1>
        </div>
        <div class="flex flex-col">
            <h2 class="text-2xl font-bold mb-8 text-dark dark:text-light">
                Buttons
            </h2>
            <div class="flex flex-col gap-2">
                <UButton>Button</UButton>
                <UButton loading>Button</UButton>
                <UButton
                    icon="i-heroicons-pencil-square"
                    size="sm"
                    color="primary"
                    variant="solid"
                    label="Button"
                    :trailing="false"
                />
                <UButton color="neutral" variant="outline">Button</UButton>
                <UButton color="neutral" variant="subtle">Button</UButton>
                <UFieldGroup size="sm" orientation="horizontal">
                    <UButton label="Action" color="neutral" variant="outline" />
                    <UButton
                        icon="i-heroicons-chevron-down-20-solid"
                        color="neutral" variant="subtle"
                    />
                </UFieldGroup>
                <UButton label="Button" color="neutral" variant="subtle">
                    <template #leading>
                        <UAvatar
                            src="https://avatars.githubusercontent.com/u/739984?v=4"
                            size="3xs"
                        />
                    </template>
                </UButton>
                <UButton label="Button" color="neutral" variant="subtle">
                    <template #trailing>
                        <UIcon name="i-heroicons-arrow-right-20-solid" />
                    </template>
                </UButton>
            </div>
        </div>
        <div class="flex flex-col mt-24">
            <h2 class="text-2xl font-bold mb-8 text-dark dark:text-light">
                Links
            </h2>
            <div class="flex flex-col gap-2">
                <UButton to="https://tuxify.tux-inc.com" target="_blank" variant="ghost">
                    Link
                </UButton>
            </div>
        </div>
        <div class="flex flex-col mt-24">
            <h2 class="text-2xl font-bold mb-8 text-dark dark:text-light">
                Navbar
            </h2>
            <div class="flex flex-col gap-2">
                <Navbar></Navbar>
            </div>
        </div>
        <div class="flex flex-col mt-24">
            <h2 class="text-2xl font-bold mb-8 text-dark dark:text-light">
                Sidebar
            </h2>
            <div class="flex flex-col gap-2"></div>
        </div>
    </div>
</template>
