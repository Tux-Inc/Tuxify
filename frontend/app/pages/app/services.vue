<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the oauth page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { IServiceDisplay } from "~/types/IServiceDisplay";

definePageMeta({
    layout: "app-navigation",
});

const servicesDisplay = ref<IServiceDisplay[]>([]);
const route = useRoute();
const router = useRouter();
const toast = useToast();

async function loadServices() {
    const res = await useApiRequest<IServiceDisplay[]>("/providers");
    servicesDisplay.value = res._data as IServiceDisplay[];
}

/** Result of a provider linking, sent back by the API as ?linked= or ?error=. */
function showLinkingResult() {
    const { linked, error } = route.query;
    if (typeof linked === "string") {
        toast.add({
            color: "success",
            icon: "i-heroicons-check-circle",
            title: "Success",
            description: `${linked} is now connected`,
        });
    } else if (typeof error === "string") {
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-circle",
            title: "Error",
            description: `${error} could not be connected, please try again`,
        });
    } else {
        return;
    }
    router.replace({ query: {} });
}

onMounted(async () => {
    showLinkingResult();
    await loadServices();
});
</script>

<template>
    <div class="flex flex-col gap-x-6 gap-y-10 justify-center max">
        <Head>
            <Title>Services</Title>
        </Head>
        <div>
            <h1
                class="text-4xl font-bold text-dark dark:text-light hidden sm:block"
            >
                Services
            </h1>
            <span class="text-dark dark:text-light">
                On this page you can connect your services to your account.
            </span>
        </div>
        <div
            class="container mx-auto my-auto grid md:grid-cols-3 sm:grid-cols-1 gap-8 text-center"
        >
            <ServiceDisplay
                v-for="service in servicesDisplay"
                :image="service.image"
                :name="service.name"
                :title="service.title"
                :description="service.description"
                :isConnected="service.isConnected"
                :actions="service.actions"
                :reactions="service.reactions"
                @changed="loadServices"
            />
        </div>
    </div>
</template>

<style scoped></style>
