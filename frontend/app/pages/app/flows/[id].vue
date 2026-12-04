<!--
SPDX-License-Identifier: MIT
File Name: [id].vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is flow slug page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { IFlow } from "~/types/IFlow";
import type { IBlockFullProps } from "~/types/IBlockFullProps";
definePageMeta({
    layout: "app-navigation",
});
const toast = useToast();

const flowId = useRoute().params.id;

const currentFlow = ref<IFlow>({} as IFlow);
const deleted = ref(false);
const isSaving = ref(false);
const editingName = ref(false);
const editingDescription = ref(false);

const contextualItems = [
    [
        {
            label: "Delete",
            icon: "i-heroicons-trash",
            onSelect: async () => {
                await deleteFlow();
                deleted.value = true;
                navigateTo("/app/flows");
            },
        },
    ],
];

async function getFlow(): Promise<IFlow | undefined> {
    try {
        const res = await useApiRequest<IFlow>(`/flows/${flowId}`);
        if (!res._data) {
            navigateTo("/app/flows");
            toast.add({
                color: "error",
                icon: "i-heroicons-exclamation-circle",
                title: `Error`,
                description: `Flow not found`,
            });
        } else {
            console.log(res._data);
            return res._data;
        }
    } catch (e: any) {
        navigateTo("/app/flows");
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-circle",
            title: `Error ${e.response?.status}`,
            description: e.response?.statusText,
        });
    }
}

async function updateFlow(): Promise<IFlow | undefined> {
    try {
        isSaving.value = true;
        const res = await useApiRequest<IFlow>(`/flows/${flowId}`, {
            method: "PUT",
            body: JSON.stringify(currentFlow.value),
        });
        if (!res._data) {
            isSaving.value = false;
            toast.add({
                color: "error",
                icon: "i-heroicons-exclamation-circle",
                title: `Error`,
                description: `Flow not found`,
            });
        } else {
            isSaving.value = false;
            return res._data;
        }
    } catch (e: any) {
        isSaving.value = false;
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-circle",
            title: `Error ${e.response?.status}`,
            description: e.response?.statusText,
        });
    }
}

async function deleteFlow(): Promise<IFlow | undefined> {
    try {
        const res = await useApiRequest<IFlow>(`/flows/${flowId}`, {
            method: "DELETE",
        });
        if (!res._data) {
            toast.add({
                color: "error",
                icon: "i-heroicons-exclamation-circle",
                title: `Error`,
                description: `Flow not found`,
            });
        } else {
            return res._data;
        }
    } catch (e: any) {
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-circle",
            title: `Error ${e.response?.status}`,
            description: e.response?.statusText,
        });
    }
}
onMounted(async () => {
    currentFlow.value = (await getFlow()) as IFlow;
});
onBeforeUnmount(async () => {
    if (!deleted.value) {
        await updateFlow();
    }
});

function flowComponentUpdated(flowData: IBlockFullProps[]) {
    currentFlow.value.data = flowData;
}
</script>

<template>
    <div>
        <Head>
            <Title>{{ currentFlow.name }} | Flows</Title>
        </Head>
        <div
            class="flex items-start justify-between gap-4 flex-wrap md:flex-nowrap"
        >
            <div class="flex flex-col gap-2">
                <div class="flex flex-col">
                    <div
                        v-if="!editingName"
                        @click="editingName = true"
                        class="flex items-center cursor-pointer"
                    >
                        <h1
                            class="text-4xl font-bold text-dark dark:text-light"
                        >
                            {{ currentFlow.name }}
                        </h1>
                        <UIcon name="i-heroicons-pencil-solid" class="ml-2" />
                    </div>
                    <UInput
                        v-else
                        autofocus
                        v-model="currentFlow.name"
                        class="text-4xl font-bold text-dark dark:text-light border rounded-sm"
                        @blur="editingName = false"
                    />
                    <span class="text-sm text-gray-500 dark:text-gray-400"
                        >ID: {{ currentFlow._id }}</span
                    >
                </div>

                <div class="flex flex-col mt-2">
                    <div class="flex gap-2">
                        <USwitch v-model="currentFlow.enabled" />
                        <span class="text-sm text-dark dark:text-light">{{
                            currentFlow.enabled ? "Enabled" : "Disabled"
                        }}</span>
                    </div>
                </div>
                <div class="flex flex-col">
                    <label class="text-sm text-gray-500 dark:text-gray-400"
                        >Description</label
                    >
                    <div
                        v-if="!editingDescription"
                        @click="editingDescription = true"
                        class="flex items-center cursor-pointer"
                    >
                        <span
                            class="text-sm text-dark dark:text-light text-justify"
                            >{{
                                currentFlow.description
                                    ? currentFlow.description
                                    : "No description"
                            }}</span
                        >
                        <UIcon name="i-heroicons-pencil-solid" class="ml-2" />
                    </div>
                    <UTextarea
                        v-else
                        autofocus
                        v-model="currentFlow.description"
                        class="border rounded-sm text-dark dark:text-light w-full"
                        @blur="editingDescription = false"
                    ></UTextarea>
                </div>

                <div class="flex flex-col">
                    <label class="text-sm text-gray-500 dark:text-gray-400"
                        >Last run</label
                    >
                    <span class="text-sm text-dark dark:text-light">{{
                        currentFlow.lastRun ? currentFlow.lastRun : "Never"
                    }}</span>
                </div>
            </div>
            <div class="flex gap-2 flex-nowrap">
                <UButton
                    @click.prevent="updateFlow"
                    size="md"
                    color="primary"
                    label="Save"
                    icon="i-heroicons-folder-arrow-down"
                    :loading="isSaving"
                />
                <UDropdownMenu
                    :items="contextualItems"
                    :content="{ side: 'bottom', align: 'start' }"
                >
                    <UButton
                        size="md"
                        color="neutral" variant="outline"
                        trailing-icon="i-heroicons-ellipsis-vertical"
                    />
                </UDropdownMenu>
            </div>
        </div>
        <div v-if="currentFlow.data">
            <div class="mt-2">
                <AppFlowTrace />
            </div>
            <div class="w-full mt-4">
                <AppFlowBlockContainer
                    :flow-data="currentFlow.data"
                    @flow-update="flowComponentUpdated($event)"
                />
            </div>
        </div>
        <!-- TODO: Add a switcher to switch to graph mode
        <Graph />
        -->
    </div>
</template>
