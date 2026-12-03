<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the oauth page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { IFlow } from "~/types/IFlow";

const toast = useToast();
const { isMobile } = useDevice();

definePageMeta({
    layout: "app-navigation",
});

let loading = ref(false);

function setLoading() {
    loading.value = !loading.value;
}

const flows = ref<IFlow[]>([]);

async function getFlows() {
    try {
        const res = await useApiRequest<IFlow[]>("/flows");
        if (!res._data) {
            toast.add({
                color: "error",
                icon: "i-heroicons-exclamation-circle",
                title: `Error`,
                description: `Flows not found`,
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
    const rawFlows: IFlow[] = (await getFlows()) ?? [];
    rawFlows.sort((a, b) => {
        return (
            new Date(b.updatedAt as Date).getTime() -
            new Date(a.updatedAt as Date).getTime()
        );
    });
    flows.value = rawFlows;
});
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-4">
        <Head>
            <Title>Home</Title>
            <Meta name="description" content="Put your description here." />
        </Head>
        <div v-if="!isMobile">
            <h1 class="text-4xl font-bold text-dark dark:text-light">Home</h1>
        </div>
    </div>
    <div class="gap-4 mt-10">
        <div
            class="border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900"
        >
            <ProfileCard />
        </div>
    </div>
    <div v-if="flows.length === 0">
        <AppFlowHomeEmptyList
            class="flex items-center justify-center gap-4 mt-10"
        />
    </div>
    <div
        class="grid md:grid-cols-2 grid-cols-1 items-center justify-between gap-4 mt-10"
        v-else
    >
        <AppFlowHomeCard v-for="flow in flows" :key="flow._id" :flow="flow" />
    </div>
  </div>
</template>
