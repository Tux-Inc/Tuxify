<!--
SPDX-License-Identifier: MIT
File Name: about.json.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the about page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
const runtimeConfig = useRuntimeConfig();

navigateTo(`${runtimeConfig.public.API_BASE_URL}/about.json`, {
    external: true,
});
</script>

<template></template>
