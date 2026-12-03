/*
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: iOS Universal Links: lets the app open /oauth/app (end of an
OAuth sign-in). Pre-rendered at build time when APPLE_TEAM_ID is set
(nuxt.config.ts); nginx serves it as application/json.
*/

export default defineEventHandler((event) => {
    const { appLinks } = useRuntimeConfig();
    setHeader(event, "content-type", "application/json");
    return {
        applinks: {
            details: [
                {
                    appIDs: [`${appLinks.appleTeamId}.${appLinks.appId}`],
                    components: [{ "/": "/oauth/app*" }],
                },
            ],
        },
    };
});
