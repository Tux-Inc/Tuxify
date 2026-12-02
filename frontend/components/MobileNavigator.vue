<!--
SPDX-License-Identifier: MIT
File Name: MobileNavigator.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the mobile navigator component

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
const menus = [
    {
        name: "Home",
        icon: "i-heroicons-home",
        path: "/app",
    },
    {
        name: "Flows",
        icon: "i-heroicons-link",
        path: "/app/flows",
    },
    {
        name: "Services",
        icon: "i-heroicons-server",
        path: "/app/services",
    },
    {
        name: "Settings",
        icon: "i-heroicons-cog",
        path: "/app/settings",
    },
];
</script>

<template>
    <header
        class="fixed w-screen bottom-0 z-50 border-t border-gray-200 dark:border-gray-800 bg-gray-50/75 dark:bg-base-dark/75 dark:bg-opacity-60 backdrop-blur"
    >
        <div
            class="flex items-start justify-between min-h-[--mobile-menu-height] max-h-[--mobile-menu-height] py-2 px-4 bg-light dark:bg-dark"
        >
            <MobileNavigationButton
                v-for="menu in menus"
                :key="menu.name"
                :text="menu.name"
                :icon="menu.icon"
                :onClick="() => navigateTo(menu.path)"
            ></MobileNavigationButton>
        </div>
    </header>
</template>
