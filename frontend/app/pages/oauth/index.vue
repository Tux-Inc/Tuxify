<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the oauth page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
/*
 * Landing page after an OAuth login: the auth API has set the refresh token in an
 * httpOnly cookie (no token in the URL any more); get an access token from it.
 */
const toast = useToast();
const auth = useAuth();

onMounted(async () => {
    if (await auth.refresh()) {
        toast.add({
            color: "success",
            icon: "i-heroicons-check-circle",
            title: "Success",
            description: "You are now logged in",
        });
        await navigateTo("/app");
    } else {
        toast.add({
            color: "error",
            icon: "i-heroicons-exclamation-triangle",
            title: "Error",
            description: "The login failed, please try again",
        });
        await navigateTo("/auth/sign-in");
    }
});
</script>

<style scoped>
.loader {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    position: relative;
    animation: rotate 1s linear infinite;
}
.loader::before {
    content: "";
    box-sizing: border-box;
    position: absolute;
    inset: 0px;
    border-radius: 50%;
    border: 5px solid #fff;
    animation: prixClipFix 2s linear infinite;
}

@keyframes rotate {
    100% {
        transform: rotate(360deg);
    }
}

@keyframes prixClipFix {
    0% {
        clip-path: polygon(50% 50%, 0 0, 0 0, 0 0, 0 0, 0 0);
    }
    25% {
        clip-path: polygon(50% 50%, 0 0, 100% 0, 100% 0, 100% 0, 100% 0);
    }
    50% {
        clip-path: polygon(
            50% 50%,
            0 0,
            100% 0,
            100% 100%,
            100% 100%,
            100% 100%
        );
    }
    75% {
        clip-path: polygon(50% 50%, 0 0, 100% 0, 100% 100%, 0 100%, 0 100%);
    }
    100% {
        clip-path: polygon(50% 50%, 0 0, 100% 0, 100% 100%, 0 100%, 0 0);
    }
}
</style>

<template>
    <div class="h-screen w-full flex flex-col items-center justify-center">
        <span class="loader"></span>
    </div>
</template>
