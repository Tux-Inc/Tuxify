<!--
SPDX-License-Identifier: MIT
File Name: app-navigation.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the app navigation layout

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from "@nuxt/ui";

const toast = useToast();
const searchTerm = ref("");
const isNewFlowModalOpen = ref(false);
const isCommandPaletteOpen = ref(false);
const { $listen, $event } = useNuxtApp();

const sendEvent = (event: string) => {
    isCommandPaletteOpen.value = false;
    $event(event);
};

defineShortcuts({
    meta_k: {
        usingInput: true,
        handler: () => {
            isCommandPaletteOpen.value = !isCommandPaletteOpen.value;
        },
    },
    meta_shift_f: {
        usingInput: true,
        handler: () => {
            isNewFlowModalOpen.value = !isNewFlowModalOpen.value;
        },
    },
});

$listen("app:newFlow", () => {
    isNewFlowModalOpen.value = !isNewFlowModalOpen.value;
});

$listen("app:flowCreated", () => {
    isNewFlowModalOpen.value = false;
});

$listen("app:commandPalette", () => {
    isCommandPaletteOpen.value = !isCommandPaletteOpen.value;
});

const users = [
    {
        id: "benjamincanac",
        label: "benjamincanac",
        to: "https://github.com/benjamincanac",
        target: "_blank",
        avatar: { src: "https://avatars.githubusercontent.com/u/739984?v=4" },
    },
    {
        id: "Atinux",
        label: "Atinux",
        to: "https://github.com/Atinux",
        target: "_blank",
        avatar: { src: "https://avatars.githubusercontent.com/u/904724?v=4" },
    },
    {
        id: "smarroufin",
        label: "smarroufin",
        to: "https://github.com/smarroufin",
        target: "_blank",
        avatar: { src: "https://avatars.githubusercontent.com/u/7547335?v=4" },
    },
];

const actions: CommandPaletteItem[] = [
    {
        id: "new-flow",
        label: "Create a new flow",
        icon: "i-heroicons-link",
        onSelect: () => sendEvent("app:newFlow"),
        kbds: ["meta", "shift", "F"],
    },
    {
        id: "new-team",
        label: "Create a new team",
        icon: "i-heroicons-user-group",
        onSelect: () => toast.add({ title: "New team added!" }),
        kbds: ["meta", "shift", "T"],
    },
    {
        id: "report",
        label: "Report a bug",
        icon: "i-heroicons-bug-ant",
        onSelect: () => toast.add({ title: "Bug reported!" }),
        kbds: ["meta", "R"],
    },
];

const groups = computed<CommandPaletteGroup[]>(() => {
    const groups: CommandPaletteGroup[] = [];
    if (searchTerm.value) {
        groups.push({
            id: "users",
            items: users,
        });
    } else {
        groups.push({
            id: "recent",
            label: "Recent searches",
            items: users.slice(0, 1),
        });
    }
    groups.push({
        id: "actions",
        items: actions,
    });
    return groups.filter((group) => group.items && group.items.length > 0);
});

const route = useRoute();

const pages = [
    {
        path: "app",
        name: "Home",
    },
    {
        path: "app-flows",
        name: "Flows",
    },
    {
        path: "app-services",
        name: "Services",
    },
    {
        path: "app-settings",
        name: "Settings",
    },
];

const getHeaderTitle = (routeName: string): string => {
    let title = "Home";
    pages.forEach((page) => {
        if (page.path === routeName) {
            title = page.name;
        }
    });
    return title;
};

const { isMobile } = useDevice();
</script>

<template>
    <div class="antialiased min-h-screen bg-gray-50 dark:bg-base-dark">
        <div v-if="isMobile">
            <MobileHeaderBar :title="getHeaderTitle(String(route.name))" />
            <div class="p-4 my-[calc((var(--mobile-menu-height)))]">
                <slot />
            </div>
            <MobileNavigator />
        </div>
        <div v-else>
            <AppNavbar />
            <div class="flex flex-row items-start justify-start">
                <AppSidebar />
                <div
                    class="w-full h-full ml-(--sidebar-width) mt-(--header-height) p-6"
                >
                    <slot />
                </div>
            </div>
        </div>
        <UModal v-model:open="isCommandPaletteOpen">
            <template #content>
                <UCommandPalette
                    v-model:search-term="searchTerm"
                    :groups="groups"
                    @update:open="isCommandPaletteOpen = $event"
                />
            </template>
        </UModal>
        <UModal v-model:open="isNewFlowModalOpen">
            <template #content>
                <AppFlowNewForm />
            </template>
        </UModal>
    </div>
</template>
