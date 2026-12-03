<!--
SPDX-License-Identifier: MIT
File Name: DebitCard.vue
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Component for debit card

Copyright (c) 2023 Tux Inc.
-->

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { IRadioProps } from "~/types/IRadioProps";
import type { IDebitCardProps } from "~/types/IDebitCardProps";
import type { FormError, FormSubmitEvent } from "@nuxt/ui";

const state = ref<IDebitCardProps>({
    card: "visa",
    cardName: "John Doe",
    cardNumber: "**** **** **** 1234",
    cardExpiry: "12/22",
    cardCvc: "***",
});

const i18n = useI18n();

const validate = (state: any): FormError[] => {
    const errors = [];
    if (!state.cardName) errors.push({ name: "cardName", message: "Required" });
    if (!state.cardNumber)
        errors.push({ name: "cardNumber", message: "Required" });
    if (!state.cardExpiry)
        errors.push({ name: "cardExpiry", message: "Required" });
    if (!state.cardCvc) errors.push({ name: "cardCvc", message: "Required" });
    return errors;
};

async function submit(event: FormSubmitEvent<any>) {
    console.log(event.data);
}

const cardTypes: IRadioProps[] = [
    {
        name: "visa",
        label: "Visa",
        value: "visa",
        icon: "i-heroicons-credit-card",
        click: () => (state.value.card = "visa"),
    },
    {
        name: "mastercard",
        label: "Mastercard",
        value: "mastercard",
        icon: "i-heroicons-credit-card",
        click: () => (state.value.card = "mastercard"),
    },
    {
        name: "amex",
        label: "American Express",
        value: "amex",
        icon: "i-heroicons-credit-card",
        click: () => (state.value.card = "amex"),
    },
    {
        name: "discover",
        label: "Discover",
        value: "discover",
        icon: "i-heroicons-credit-card",
        click: () => (state.value.card = "discover"),
    },
];

const cardSelected = ref<IRadioProps>(
    cardTypes.find((card) => card.value === "visa") ?? cardTypes[0],
);
</script>

<template>
    <UForm :validate="validate" :state="state" @submit="submit">
        <span class="text-center text-dark dark:text-light font-bold text-2xl">
            {{ i18n.t("app.settings.billing.title") }}
        </span>
        <!-- Nuxt UI 4: one URadioGroup instead of a URadio per card -->
        <URadioGroup
            v-model="cardSelected.value"
            class="my-2"
            orientation="horizontal"
            :items="cardTypes"
        />
        <div class="md:grid md:grid-cols-2 gap-8">
            <UFormField
                class="my-5"
                :label="i18n.t('app.settings.billing.labels.cardName')"
            >
                <UInput
                    v-model="state.cardName"
                    :placeholder="
                        i18n.t('app.settings.billing.placeholders.cardName')
                    "
                />
            </UFormField>
            <UFormField
                class="my-5"
                :label="i18n.t('app.settings.billing.labels.cardNumber')"
            >
                <UInput
                    v-model="state.cardNumber"
                    :placeholder="
                        i18n.t('app.settings.billing.placeholders.cardNumber')
                    "
                />
            </UFormField>
        </div>
        <div class="md:grid md:grid-cols-2 gap-8">
            <UFormField
                class="my-5"
                :label="i18n.t('app.settings.billing.labels.cardExpiry')"
            >
                <UInput
                    v-model="state.cardExpiry"
                    :placeholder="
                        i18n.t('app.settings.billing.placeholders.cardExpiry')
                    "
                />
            </UFormField>
            <UFormField
                class="my-5"
                :label="i18n.t('app.settings.billing.labels.cardCvc')"
            >
                <UInput
                    v-model="state.cardCvc"
                    :placeholder="
                        i18n.t('app.settings.billing.placeholders.cardCvc')
                    "
                />
            </UFormField>
        </div>
    </UForm>
</template>
