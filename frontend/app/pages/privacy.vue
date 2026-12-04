<!--
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: Privacy policy (required by the app stores and by Google for the
Gmail access). Describes what the application actually stores and sends.
-->

<script setup lang="ts">
import { useI18n } from "vue-i18n";

definePageMeta({
    layout: "navigation",
});

const i18n = useI18n();
const updated = "2026-12-02";
const contact = "help@tuxify.tux-inc.com";

type Section = { title: string; paragraphs?: string[]; items?: string[] };

const content: Record<"en" | "fr", { title: string; intro: string; sections: Section[] }> = {
    en: {
        title: "Privacy policy",
        intro: `Tuxify connects online services to automate tasks. This page explains which data it stores, why, who receives it and how to delete it. Questions: ${contact}.`,
        sections: [
            {
                title: "Who is responsible",
                paragraphs: [
                    `Tuxify is published by Tux Inc. Contact for anything about your data: ${contact}.`,
                ],
            },
            {
                title: "What we store",
                items: [
                    "Your account: name, username, email and, if you created a password, its bcrypt hash (never the password itself).",
                    "If you sign in with Google, Microsoft or GitHub: the name and email that service gives us, and the fact that your account is linked to it.",
                    "The services you link to run your flows: their access and refresh tokens, encrypted (AES-256-GCM) before they are stored, and the identifier of the linked account (email or login).",
                    "Your flows: their name, description, steps, the values you enter and the date of their last run.",
                    "Technical data: your IP address is used to limit repeated sign-in attempts (counters kept about a minute) and appears in server logs, which are kept for a limited time for security and troubleshooting.",
                ],
            },
            {
                title: "Data of the linked services",
                paragraphs: [
                    "When a flow runs, Tuxify reads or writes in the services you linked only what the flow needs (for example the sender and subject of a new email, a task, a calendar event). This content is passed to the next steps of the flow and is not kept afterwards.",
                    "Tuxify's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. Data from Google, Microsoft or GitHub is only used to run the flows you set up: it is not sold, not used for advertising and not read by people, except with your consent or when required by law.",
                ],
            },
            {
                title: "Cookies and browser storage",
                items: [
                    "rf: keeps you signed in (refresh token, httpOnly, 7 days).",
                    "tuxify_session: tells the site a session may exist, to restore it after a reload.",
                    "oauth_state and tuxify_link_state: protect sign-in and service linking against forged requests (a few minutes).",
                    "Your display preferences (light or dark theme) are kept in your browser.",
                    "No advertising or analytics cookies.",
                ],
            },
            {
                title: "Who receives data",
                items: [
                    "Our hosting: the servers that run Tuxify, operated by Tux Inc.",
                    "Cloudflare, which delivers and protects the site (it sees your IP address and requests).",
                    "Our email provider, to send the confirmation and password reset emails.",
                    "Google, Microsoft or GitHub: only the services you sign in with or link, and only to run your flows.",
                    "Gravatar: your avatar is loaded from Gravatar with a hash of your email.",
                    "We do not sell your data.",
                ],
            },
            {
                title: "How long we keep it",
                paragraphs: [
                    "Your data is kept while your account exists. Deleting the account immediately deletes the account, your flows and the linked services with their tokens. Database backups, kept up to 14 days, are then erased in turn.",
                ],
            },
            {
                title: "Your rights",
                paragraphs: [
                    `You can access, correct, export or delete your data, and object to its use. Delete your account at any time in Settings → Delete my account, or write to ${contact}. In the European Union you can also lodge a complaint with your data protection authority (in France, the CNIL).`,
                ],
            },
            {
                title: "Children",
                paragraphs: ["Tuxify is not intended for children under 15."],
            },
            {
                title: "Changes",
                paragraphs: [
                    "We will update this page when what Tuxify does with your data changes, with the date below.",
                ],
            },
        ],
    },
    fr: {
        title: "Politique de confidentialité",
        intro: `Tuxify relie des services en ligne pour automatiser des tâches. Cette page explique quelles données il conserve, pourquoi, qui les reçoit et comment les supprimer. Questions : ${contact}.`,
        sections: [
            {
                title: "Responsable",
                paragraphs: [
                    `Tuxify est édité par Tux Inc. Contact pour toute question sur vos données : ${contact}.`,
                ],
            },
            {
                title: "Ce que nous conservons",
                items: [
                    "Votre compte : nom, nom d'utilisateur, email et, si vous avez créé un mot de passe, son empreinte bcrypt (jamais le mot de passe lui-même).",
                    "Si vous vous connectez avec Google, Microsoft ou GitHub : le nom et l'email que ce service nous transmet, et le lien entre votre compte et lui.",
                    "Les services que vous liez pour vos flows : leurs jetons d'accès et de renouvellement, chiffrés (AES-256-GCM) avant d'être enregistrés, et l'identifiant du compte lié (email ou identifiant).",
                    "Vos flows : leur nom, description, étapes, les valeurs que vous saisissez et la date de leur dernière exécution.",
                    "Données techniques : votre adresse IP sert à limiter les tentatives de connexion répétées (compteurs conservés environ une minute) et figure dans les journaux des serveurs, conservés une durée limitée pour la sécurité et le dépannage.",
                ],
            },
            {
                title: "Données des services liés",
                paragraphs: [
                    "Quand un flow s'exécute, Tuxify lit ou écrit dans les services liés uniquement ce dont le flow a besoin (par exemple l'expéditeur et l'objet d'un nouvel email, une tâche, un événement d'agenda). Ce contenu est transmis aux étapes suivantes du flow et n'est pas conservé ensuite.",
                    "L'utilisation et le transfert par Tuxify des informations reçues des API Google respectent la Google API Services User Data Policy, y compris les exigences de « Limited Use ». Les données de Google, Microsoft ou GitHub servent uniquement à exécuter les flows que vous avez configurés : elles ne sont ni vendues, ni utilisées pour de la publicité, ni lues par des personnes, sauf avec votre accord ou si la loi l'exige.",
                ],
            },
            {
                title: "Cookies et stockage du navigateur",
                items: [
                    "rf : vous garde connecté (jeton de renouvellement, httpOnly, 7 jours).",
                    "tuxify_session : indique au site qu'une session peut exister, pour la restaurer après un rechargement.",
                    "oauth_state et tuxify_link_state : protègent la connexion et la liaison des services contre les requêtes falsifiées (quelques minutes).",
                    "Vos préférences d'affichage (thème clair ou sombre) sont conservées dans votre navigateur.",
                    "Aucun cookie publicitaire ni de mesure d'audience.",
                ],
            },
            {
                title: "Qui reçoit des données",
                items: [
                    "Notre hébergement : les serveurs qui font fonctionner Tuxify, exploités par Tux Inc.",
                    "Cloudflare, qui distribue et protège le site (il voit votre adresse IP et vos requêtes).",
                    "Notre prestataire d'emails, pour envoyer les emails de confirmation et de réinitialisation du mot de passe.",
                    "Google, Microsoft ou GitHub : uniquement les services avec lesquels vous vous connectez ou que vous liez, et uniquement pour exécuter vos flows.",
                    "Gravatar : votre avatar est chargé depuis Gravatar à partir d'une empreinte de votre email.",
                    "Nous ne vendons pas vos données.",
                ],
            },
            {
                title: "Durée de conservation",
                paragraphs: [
                    "Vos données sont conservées tant que votre compte existe. La suppression du compte supprime immédiatement le compte, vos flows et les services liés avec leurs jetons. Les sauvegardes de la base, conservées 14 jours au plus, sont ensuite effacées à leur tour.",
                ],
            },
            {
                title: "Vos droits",
                paragraphs: [
                    `Vous pouvez accéder à vos données, les corriger, les exporter ou les supprimer, et vous opposer à leur utilisation. Supprimez votre compte à tout moment dans Paramètres → Supprimer mon compte, ou écrivez à ${contact}. Vous pouvez aussi introduire une réclamation auprès de la CNIL.`,
                ],
            },
            {
                title: "Enfants",
                paragraphs: ["Tuxify n'est pas destiné aux moins de 15 ans."],
            },
            {
                title: "Modifications",
                paragraphs: [
                    "Nous mettrons cette page à jour si l'usage de vos données change, avec la date ci-dessous.",
                ],
            },
        ],
    },
};

const page = computed(() => content[i18n.locale.value === "fr" ? "fr" : "en"]);
</script>

<template>
    <div class="max-w-3xl mx-auto px-4 pt-24 pb-16 sm:pt-32 text-dark dark:text-light">
        <Head>
            <Title>{{ page.title }}</Title>
            <Meta name="description" :content="page.intro" />
        </Head>
        <h1 class="text-4xl font-bold mb-6">{{ page.title }}</h1>
        <p class="mb-8 text-gray-700 dark:text-gray-300">{{ page.intro }}</p>
        <section v-for="section in page.sections" :key="section.title" class="mb-8">
            <h2 class="text-2xl font-bold mb-3">{{ section.title }}</h2>
            <p
                v-for="(paragraph, index) in section.paragraphs ?? []"
                :key="index"
                class="mb-3 text-gray-700 dark:text-gray-300"
            >
                {{ paragraph }}
            </p>
            <ul
                v-if="section.items"
                class="list-disc pl-6 space-y-2 text-gray-700 dark:text-gray-300"
            >
                <li v-for="(item, index) in section.items" :key="index">{{ item }}</li>
            </ul>
        </section>
        <p class="text-sm text-gray-500">
            {{ i18n.locale.value === "fr" ? "Dernière mise à jour :" : "Last updated:" }}
            {{ updated }}
        </p>
    </div>
</template>
