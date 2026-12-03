<!--
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: Deletion of the account (required by the app stores): the
password, or the email typed again for an account created with Google,
Microsoft or GitHub.
-->

<script setup lang="ts">
import { useI18n } from "vue-i18n";

const i18n = useI18n();
const toast = useToast();
const { user, deleteAccount } = useAuth();

const open = ref(false);
const confirmation = ref("");
const deleting = ref(false);
const failed = ref(false);
// accounts created with an external provider have no password
const usesPassword = computed(() => user.value?.hasPassword !== false);

function start() {
    confirmation.value = "";
    failed.value = false;
    open.value = true;
}

async function confirmDeletion() {
    deleting.value = true;
    failed.value = false;
    try {
        await deleteAccount(
            usesPassword.value
                ? { password: confirmation.value }
                : { email: confirmation.value },
        );
        open.value = false;
        toast.add({
            color: "success",
            icon: "i-heroicons-check-circle",
            title: i18n.t("app.settings.deleteAccount.success"),
        });
        await navigateTo("/");
    } catch {
        failed.value = true;
    } finally {
        deleting.value = false;
    }
}
</script>

<template>
    <div
        class="mt-6 rounded-lg border border-red-300 dark:border-red-800 p-5 flex flex-col gap-3"
    >
        <span class="text-dark dark:text-light font-bold text-2xl">
            {{ i18n.t("app.settings.deleteAccount.title") }}
        </span>
        <p class="text-sm text-gray-600 dark:text-gray-400">
            {{ i18n.t("app.settings.deleteAccount.description") }}
        </p>
        <div>
            <UButton
                color="error"
                variant="solid"
                icon="i-heroicons-trash"
                :label="i18n.t('app.settings.deleteAccount.button')"
                @click="start"
            />
        </div>

        <UModal v-model:open="open">

            <template #content>
                <form class="p-6 flex flex-col gap-4" @submit.prevent="confirmDeletion">
                    <h2 class="text-xl font-bold text-dark dark:text-light">
                        {{ i18n.t("app.settings.deleteAccount.modalTitle") }}
                    </h2>
                    <p class="text-sm text-gray-600 dark:text-gray-400">
                        {{ i18n.t("app.settings.deleteAccount.description") }}
                    </p>
                    <UFormField
                        :label="
                            usesPassword
                                ? i18n.t('app.settings.deleteAccount.passwordLabel')
                                : i18n.t('app.settings.deleteAccount.emailLabel')
                        "
                        :error="
                            failed ? i18n.t('app.settings.deleteAccount.error') : undefined
                        "
                    >
                        <UInput
                            v-model="confirmation"
                            :type="usesPassword ? 'password' : 'email'"
                            :autocomplete="usesPassword ? 'current-password' : 'email'"
                            autofocus
                        />
                    </UFormField>
                    <div class="flex justify-end gap-2">
                        <UButton
                            color="neutral"
                            variant="ghost"
                            :label="i18n.t('app.settings.deleteAccount.cancel')"
                            @click="open = false"
                        />
                        <UButton
                            type="submit"
                            color="error"
                            :loading="deleting"
                            :disabled="!confirmation"
                            :label="i18n.t('app.settings.deleteAccount.confirm')"
                        />
                    </div>
                </form>

            </template>
        </UModal>
    </div>
</template>
