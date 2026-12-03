<!--
SPDX-License-Identifier: MIT
File Name: default.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the default layout

Copyright (c) 2023 Tux Inc.
-->

<template>
    <div
        class="antialiased min-w-screen min-h-screen bg-gray-50 dark:bg-base-dark"
    >
        <div
            class="min-h-[calc(100vh-var(--header-height))] mx-auto px-4 md:px-6 lg:px-8 max-w-7xl"
        >
            <slot />
        </div>
    </div>
</template>
