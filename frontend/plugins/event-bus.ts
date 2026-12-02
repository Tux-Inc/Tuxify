// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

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
