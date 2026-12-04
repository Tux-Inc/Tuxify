<!--
SPDX-License-Identifier: MIT
File Name: MobileNavigationButton.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the component for the mobile navigation button.

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { IButtonLinkProps } from "~/types/IButtonLinkProps";

const props = withDefaults(defineProps<IButtonLinkProps>(), {
    text: "",
    iconPosition: "left",
    size: "medium",
    onClick: () => {
        console.log("Default link click handler");
    },
});
</script>

<template>
    <button
        @click.prevent="props.onClick"
        class="flex flex-col items-center justify-start text-sm px-4 py-2 text-md rounded-lg cursor-pointer transition duration-50 ease-in-out text-dark dark:text-light"
        :class="props.customClass"
    >
        <!-- UIcon: since Nuxt UI 2.16 the i-heroicons-* CSS classes no longer exist -->
        <UIcon v-if="props.icon" :name="props.icon" class="text-xl" />
        {{ props.text }}
    </button>
</template>
