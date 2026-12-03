<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the oauth page

Copyright (c) 2023 Tux Inc.
-->

<script lang="ts" setup>
import { useI18n } from "vue-i18n";
import type { IServiceDisplay } from "~/types/IServiceDisplay";

definePageMeta({
    layout: "navigation",
});

const i18n = useI18n();

const servicesDisplay = ref<IServiceDisplay[]>([]);

onMounted(async () => {
    try {
        const res = await useApiRequest<IServiceDisplay[]>("/providers/infos");
        servicesDisplay.value = res._data as IServiceDisplay[];
    } catch (e: any) {
        console.log(e);
    }
});

function checkIntegration(service: IServiceDisplay[], index: number) {
    if (index === service.length - 1 && service.length % 3 === 0) {
        return "";
    } else if (
        index === service.length - 2 &&
        service.length % 2 === 0 &&
        service.length % 3 !== 0
    ) {
        return "md:col-start-2";
    } else if (index === service.length - 1 && service.length % 3 === 0) {
        return "md:col-start-2";
    } else if (index === service.length - 1 && (service.length + 1) % 3 !== 0) {
        return "md:col-start-3";
    }
}
</script>

<template>
    <div
        class="py-24 sm:py-32 md:py-40 relative mb-[calc(var(--header-height)*2)]"
    >
        <Head>
            <Title>Tuxify Integration</Title>
            <Meta name="description" content="Put your description here." />
        </Head>
        <div class="mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div class="relative z-[1] text-center">
                <h1
                    class="text-4xl font-extrabold text-dark dark:text-light sm:text-5xl md:text-6xl"
                    v-html="i18n.t('landing.integration.title')"
                />
                <p
                    class="mt-6 text-lg tracking-tight text-gray-600 dark:text-gray-300"
                >
                    {{ i18n.t("landing.integration.description") }}
                </p>
            </div>
        </div>
        <div
            class="mt-10 flex flex-wrap justify-centermax text-center mx-auto my-auto grid sm:grid-cols-1 gap-8 md:grid-cols-6 text-5xl md:text-6xl"
        >
            <IntegrationList
                v-for="(service, index) in servicesDisplay"
                :class="`${checkIntegration(servicesDisplay, index)}`"
                :description="service.description"
                :icon="service.image"
                :title="service.title"
                :alt="service.name"
                class="md:col-span-2 flex flex-col justify-center"
            />
        </div>
    </div>
</template>
