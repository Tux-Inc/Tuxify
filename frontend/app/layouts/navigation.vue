<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the oauth page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import BurgerMenu from "~/components/App/AppBurgerMenu.vue";

const isOpen = ref(false);

const setOpened = () => (isOpen.value = !isOpen.value);

const { isMobile } = useDevice();
</script>

<template>
    <div class="antialiased relative min-h-screen bg-gray-50 dark:bg-base-dark">
        <NuxtImg
            alt="hero"
            format="webp"
            quality="100"
            src="/landing/main/hero.webp"
            class="dark:hidden sm:w-screen md:w-[calc(100vh-var(--header-weight))] md:mx-auto inset-0 h-[20rem] left-0 overflow-hidden absolute object-fit"
        />
        <NuxtImg
            alt="hero"
            format="webp"
            quality="100"
            src="/landing/main/hero-dark.webp"
            class="hidden dark:block sm:w-screen md:w-[calc(100vh-var(--header-weight))] md:mx-auto inset-0 h-[20rem] left-0 overflow-hidden absolute object-fit"
        />
        <div v-if="!isMobile">
            <Navbar :isOpen="isOpen" @setOpened="setOpened" />
        </div>
        <div v-else>
            <BurgerMenu :isOpen="isOpen" @setOpened="setOpened" />
        </div>
        <div
            class="min-h-[calc(100vh-var(--header-height))] mx-auto px-4 md:px-6 lg:px-8 max-w-7xl"
        >
            <slot />
        </div>
        <Footer />
    </div>
</template>
