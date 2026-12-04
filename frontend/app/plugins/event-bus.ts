/*
SPDX-License-Identifier: MIT
File Name: event-bus.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Event bus plugin for NuxtJS

Copyright (c) 2023 Tux Inc.
*/

import mitt from "mitt";

/* The code is exporting a default function that defines a NuxtJS plugin. */
export default defineNuxtPlugin((nuxtApp) => {
    const emitter = mitt();

    return {
        provide: {
            event: emitter.emit,
            listen: emitter.on,
        },
    };
});
