<!--
SPDX-License-Identifier: MIT
File Name: app.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the main app file

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts"></script>

<style>
.page-enter-active,
.page-leave-active {
    transition: all 0.2s;
}
.page-enter-from,
.page-leave-to {
    opacity: 0;
    transform: translateX(20px);
}

.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}
</style>

<template>
    <!-- UApp: toasts, tooltips and modals of Nuxt UI (was UNotifications) -->
    <UApp>
        <NuxtLayout>
            <main>
                <NuxtLoadingIndicator />
                <NuxtPage />
            </main>
        </NuxtLayout>
    </UApp>
</template>
