<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the service display component

Copyright (c) 2023 Tux Inc.
-->

<script lang="ts" setup>
import type { IServiceDisplay } from "~/types/IServiceDisplay";

const toast = useToast();
const emit = defineEmits<{ changed: [] }>();

const props = withDefaults(defineProps<IServiceDisplay>(), {
    image: "",
    title: "",
    name: "",
    description: "",
    isConnected: false,
});

async function connect() {
    try {
        // The API sets the linking state as a cookie, checked on the OAuth callback.
        const res = await useApiRequest<string>(`/providers/${props.name}/add`, {
            credentials: "include",
        });
        navigateTo(res._data as string, { external: true });
    } catch (e: any) {
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-circle",
            title: `Error ${e.response?.status}`,
            description: e.response?.statusText,
        });
        return;
    }
}

async function disconnect() {
    try {
        const res = await useApiRequest<string>(`/providers/${props.name}`, {
            method: "DELETE",
        });
        toast.add({
            color: "success",
            icon: "i-heroicons-check-circle",
            title: "Success",
            description: res._data as string,
        });
        emit("changed");
    } catch (e: any) {
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-circle",
            title: `Error ${e.response?.status}`,
            description: e.response?.statusText,
        });
        return;
    }
}
</script>

<template>
    <div
        class="overflow-hidden rounded-lg divide-y divide-gray-200 dark:divide-gray-800 ring-1 ring-gray-200 dark:ring-gray-800 shadow-sm bg-white dark:bg-gray-900 p-4"
    >
        <div
            class="flex flex-col items-start justify-between gap-4 text-start h-full"
        >
            <div>
                <div class="flex gap-2 items-center">
                    <UTooltip :text="title">
                        <NuxtImg
                            :src="image"
                            :alt="name"
                            class="w-10 h-10 mx-auto text-primary"
                            format="svg"
                            quality="100"
                        />
                    </UTooltip>
                    <span class="text-2xl font-bold text-dark dark:text-light">
                        {{ title }}
                    </span>
                </div>
                <div class="mt-2">
                    <span class="text-sm text-gray-500 dark:text-gray-400">
                        {{ description }}
                    </span>
                </div>
                <div class="flex flex-col gap-2 mt-2">
                    <div class="flex flex-col">
                        <span class="text-sm font-bold uppercase">Actions</span>
                        <span v-for="action in actions" :key="action.name" :title="action.name">
                            {{ action.title || action.name }}
                        </span>
                    </div>
                    <div class="flex flex-col">
                        <span class="text-sm font-bold uppercase">
                            Reactions
                        </span>
                        <span v-for="reaction in reactions" :key="reaction.name" :title="reaction.name">
                            {{ reaction.title || reaction.name }}
                        </span>
                    </div>
                </div>
            </div>
            <div class="w-full flex flex-row justify-end gap-2">
                <UButton
                    v-if="isConnected"
                    color="neutral" variant="subtle"
                    icon="i-heroicons-arrow-left-on-rectangle"
                    label="Disconnect service"
                    @click.prevent="disconnect"
                />
                <UButton
                    v-if="!isConnected"
                    icon="i-heroicons-arrow-right-on-rectangle"
                    label="Link account"
                    @click.prevent="connect"
                />
            </div>
        </div>
    </div>
</template>
