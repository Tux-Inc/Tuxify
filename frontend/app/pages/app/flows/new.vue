<!--
SPDX-License-Identifier: MIT
File Name: new.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the new flow page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
definePageMeta({
    layout: "app-navigation",
});
let loading = ref(false);
function setLoading() {
    loading.value = !loading.value;
}
</script>

<template>
    <div>
        <div class="flex items-center justify-between gap-4">
            <h1 class="text-4xl font-bold text-dark dark:text-light">
                New Flow
            </h1>
            <UButton
                @click="setLoading"
                :loading="loading"
                color="primary"
                variant="solid"
                >Toggle loading</UButton
            >
        </div>
        <div class="w-full mt-4">
            <Graph />
        </div>
    </div>
</template>
