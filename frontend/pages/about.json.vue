<!-- SPDX-License-Identifier: MIT · Copyright (c) 2023 Tux Inc. -->

<script setup lang="ts">
const runtimeConfig = useRuntimeConfig();

navigateTo(`${runtimeConfig.public.API_BASE_URL}/about.json`, {
    external: true,
});
</script>

<template></template>
