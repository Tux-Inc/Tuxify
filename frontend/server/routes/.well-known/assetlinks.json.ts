/*
SPDX-License-Identifier: MIT
Copyright (c) 2023 Tux Inc.
Description: Android App Links: lets the app open the links of this site
(/oauth/app at the end of an OAuth sign-in). Pre-rendered at build time when
ANDROID_CERT_SHA256 is set (nuxt.config.ts).
*/

export default defineEventHandler((event) => {
    const { appLinks } = useRuntimeConfig();
    setHeader(event, "content-type", "application/json");
    return [
        {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
                namespace: "android_app",
                package_name: appLinks.appId,
                sha256_cert_fingerprints: appLinks.androidSha256,
            },
        },
    ];
});
