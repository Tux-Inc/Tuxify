/*
File Name: useApiRequest.client.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Custom fetcher to handle token refresh

Copyright (c) 2023 Tux Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

import type { FetchOptions, FetchRequest, FetchResponse } from "ofetch";
import { ofetch } from "ofetch";

/**
 * Request to the Tuxify API with the access token of the current session.
 * On 401/403 the access token is refreshed once (from the httpOnly refresh cookie)
 * and the request is retried; if that fails, the user is sent to the sign-in page.
 */
export const useApiRequest = async <T>(
    request: FetchRequest,
    options: FetchOptions<"json"> = {},
): Promise<FetchResponse<T>> => {
    const auth = useAuth();
    const baseURL = useRuntimeConfig().public.API_BASE_URL;

    const send = () =>
        ofetch.raw<T, "json">(request, {
            ...options,
            baseURL,
            headers: {
                ...(options.headers as Record<string, string> | undefined),
                ...(auth.accessToken.value
                    ? { Authorization: `Bearer ${auth.accessToken.value}` }
                    : {}),
            },
        }) as Promise<FetchResponse<T>>;

    try {
        return await send();
    } catch (error: any) {
        const status = error?.response?.status;
        if (status !== 401 && status !== 403) throw error;
        if (await auth.refresh()) return await send();
        useToast().add({
            color: "red",
            icon: "i-heroicons-exclamation-triangle",
            title: "Session expired",
            description: "Your session has expired. Please log in again.",
        });
        await navigateTo("/auth/sign-in");
        throw error;
    }
};
