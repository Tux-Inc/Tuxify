<!--
SPDX-License-Identifier: MIT
File Name: NewForm.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Component for new form

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import type { IFlow } from "~/types/IFlow";
import type { FormError, FormSubmitEvent } from "#ui/types";

const toast = useToast();
const { $event } = useNuxtApp();

const state = ref({
    name: undefined,
    enabled: false,
});

const validate = (state: any): FormError[] => {
    const errors = [];
    if (!state.name) errors.push({ path: "name", message: "Required" });
    return errors;
};

async function submit(event: FormSubmitEvent<IFlow>) {
    try {
        const res = await useApiRequest<IFlow>("/flows", {
            method: "POST",
            body: JSON.stringify(event.data),
        });
        $event("app:flowCreated", res._data?._id);
        navigateTo(`/app/flows/${res._data?._id}`);
    } catch (e: any) {
        toast.add({
            color: "red",
            icon: "i-heroicons-exclamation-circle",
            title: `Error ${e.response?.status}`,
            description: e.response?.statusText,
        });
    }
}
</script>

<template>
    <div class="p-4">
        <div class="flex flex-row items-center justify-start gap-2">
            <UIcon
                name="i-heroicons-link"
                class="text-sm text-primary font-bold text-dark dark:text-light"
            />
            <h1
                class="text-sm text-primary font-bold text-dark dark:text-light"
            >
                New flow
            </h1>
        </div>
        <UForm
            class="flex flex-col gap-4 mt-4"
            :state="state"
            @submit="submit"
            :validate="validate"
        >
            <UFormGroup
                label="Name"
                description="The name of the flow"
                name="name"
                required
            >
                <UInput v-model="state.name" />
            </UFormGroup>
            <UFormGroup
                label="Enabled"
                description="Enable flow by default"
                name="enabled"
            >
                <UToggle v-model="state.enabled" />
            </UFormGroup>
            <div class="flex flex-row items-center justify-end gap-4">
                <UButton type="submit" color="primary">Create flow</UButton>
            </div>
        </UForm>
    </div>
</template>
