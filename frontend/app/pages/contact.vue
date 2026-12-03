<!--
SPDX-License-Identifier: MIT
File Name: index.client.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: This file is the oauth page

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import { ref } from "vue";
import { useI18n } from "vue-i18n";
import type { FormError, FormSubmitEvent } from "@nuxt/ui";

definePageMeta({
    layout: "navigation",
});

const state = ref({
    name: "",
    email: "",
    phone: "",
    reason: "",
    message: "",
});

const reasons = [
    {
        name: "Type of request",
        value: "",
        disabled: true,
    },
    {
        name: "Ask a question",
        value: "ask",
    },
    {
        name: "Report a bug",
        value: "report",
    },
    {
        name: "Suggest an idea",
        value: "idea",
    },
    {
        name: "Suggest a feature",
        value: "feature",
    },
    {
        name: "Other",
        value: "other",
    },
];

const validate = (state: any): FormError[] => {
    const errors = [];
    if (!state.name) errors.push({ name: "name", message: "Required" });
    if (!state.email) errors.push({ name: "email", message: "Required" });
    if (!state.phone) errors.push({ name: "phone", message: "Required" });
    if (!state.reason) errors.push({ name: "reason", message: "Required" });
    return errors;
};

async function submit(event: FormSubmitEvent<any>) {
    // Do something with data
    console.log(event.data);
}

const i18n = useI18n();
</script>

<template>
    <div>
        <Head>
            <Title>Tuxify Contact</Title>
            <Meta name="description" content="Put your description here." />
        </Head>
        <div class="py-24 sm:py-32 md:py-40 relative">
            <div
                class="mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl md:mb-[calc(var(--header-height))]"
            >
                <div class="relative z-[1] text-center">
                    <h1
                        class="text-4xl font-extrabold text-dark dark:text-light sm:text-5xl md:text-6xl"
                        v-html="i18n.t('landing.contact.hero.title')"
                    />
                    <p
                        class="mt-6 text-lg tracking-tight text-gray-600 dark:text-gray-300"
                    >
                        {{ i18n.t("landing.contact.hero.description") }}
                    </p>
                </div>
            </div>
            <div
                class="container mx-auto grid gap-4 md:grid-cols-5 sm:grid-cols-1 p-4"
            >
                <div class="md:col-start-1 md:col-end-3 md:p-8 sm:p-4 my-auto">
                    <h1
                        class="text-center text-3xl font-extrabold text-dark dark:text-light my-4"
                        v-html="i18n.t('landing.contact.form.title')"
                    />
                    <p class="text-gray-600 dark:text-gray-300 text-justify">
                        {{ i18n.t("landing.contact.form.description") }}
                    </p>
                    <p class="my-5 text-center text-primary">
                        {{ i18n.t("landing.contact.form.address") }}
                    </p>
                    <div
                        class="items-center text-center text-gray-600 dark:text-gray-300"
                    >
                        <UButton
                            icon="i-heroicons-phone"
                            to="tel:+33 6 00 00 00 00"
                            color="primary"
                            variant="ghost"
                            label="+33 6 00 00 00 00"
                        />
                        <UButton
                            icon="i-heroicons-envelope"
                            to="mailto:help@tuxify.tux-inc.com"
                            color="primary"
                            variant="ghost"
                            label="help@tuxify.tux-inc.com"
                        />
                    </div>
                </div>
                <UForm
                    class="md:col-start-3 md:col-end-6 gap-4"
                    :validate="validate"
                    :state="state"
                    @submit="submit"
                >
                    <UFormField
                        class="my-5"
                        :label="i18n.t('landing.contact.form.labels.name')"
                    >
                        <UInput
                            v-model="state.name"
                            :placeholder="
                                i18n.t('landing.contact.form.placeholders.name')
                            "
                        />
                    </UFormField>
                    <UFormField
                        class="my-5"
                        :label="i18n.t('landing.contact.form.labels.email')"
                    >
                        <UInput
                            v-model="state.email"
                            :placeholder="
                                i18n.t(
                                    'landing.contact.form.placeholders.email',
                                )
                            "
                        />
                    </UFormField>
                    <UFormField
                        class="my-5"
                        :label="i18n.t('landing.contact.form.labels.phone')"
                    >
                        <UInput
                            v-model="state.phone"
                            :placeholder="
                                i18n.t(
                                    'landing.contact.form.placeholders.phone',
                                )
                            "
                        />
                    </UFormField>
                    <UFormField
                        class="my-5"
                        :label="i18n.t('landing.contact.form.labels.reason')"
                    >
                        <!-- Nuxt UI 4 refuses an empty value: the first entry
                        ("Type of request") becomes the placeholder -->
                        <USelect
                            v-model="state.reason"
                            :items="reasons.filter((reason) => reason.value)"
                            label-key="name"
                            :placeholder="reasons[0].name"
                        />
                    </UFormField>
                    <UFormField
                        class="my-5"
                        :label="i18n.t('landing.contact.form.labels.message')"
                    >
                        <UTextarea
                            v-model="state.message"
                            :placeholder="
                                i18n.t(
                                    'landing.contact.form.placeholders.message',
                                )
                            "
                        />
                    </UFormField>
                </UForm>
                <UButton
                    block
                    class="md:col-start-4 text-center"
                    type="submit"
                    :label="i18n.t('landing.contact.form.labels.submit')"
                />
            </div>
        </div>
    </div>
</template>
