/*
File Name: oauth.class.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Class for oauth

Copyright (c) 2023 Tux Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the 'Software'), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

import * as process from "process";
import { Logger } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { AuthorizationCode } from "simple-oauth2";
import { lastValueFrom } from "rxjs";
import {
    AddedProvider,
    IAuthParams,
    IClient,
    IProvider,
    ProviderEntity,
    REFRESH_REVOKED,
    RefreshRevoked,
    expiresInSeconds,
} from "@tuxify/common";

/* The `OAuthClass` is a TypeScript class that handles OAuth authentication with
GitHub and provides methods for generating authorization URLs, exchanging
authorization codes for access tokens, and refreshing tokens. */
export class OAuthClass {
    public readonly logger: Logger = new Logger(OAuthClass.name);
    private static readonly authProviderEndpoints: IProvider = {
        authorizeHost: "https://github.com",
        authorizePath: "/login/oauth/authorize",
        tokenHost: "https://github.com",
        tokenPath: "/login/oauth/access_token",
    };

    private static readonly scopes: string[] = [
        "user:email",
        "read:user",
        "repo",
        "repo:status",
        "repo_deployment",
        "public_repo",
        "repo:invite",
        "security_events",
    ];

    private readonly refreshTokensPath: string =
        "https://github.com/login/oauth/access_token";
    private readonly infoTokensPath: string = "https://api.github.com/user";

    private readonly code: AuthorizationCode;
    private readonly authorization: Omit<IAuthParams, "state">;

    /**
     * The constructor initializes the necessary properties for OAuth authorization.
     * @param {IClient} client - The `client` parameter is of type `IClient` and is
     * used to represent the client making the request. It could contain information
     * such as the client ID and client secret.
     * @param {string} url - The `url` parameter is a string that represents the URL
     * of the endpoint you want to make requests to. It could be the base URL of an
     * API or a specific endpoint URL.
     * @param {number} userId - The `userId` parameter is the unique identifier for
     * the user. It is used to identify the user for whom the authorization is being
     * generated.
     * @param {HttpService} httpService - The `httpService` parameter is an instance
     * of the `HttpService` class. It is used to make HTTP requests to the server.
     */
    constructor(
        private readonly client: IClient,
        private readonly url: string,
        private readonly httpService: HttpService,
    ) {
        this.code = new AuthorizationCode({
            client,
            auth: OAuthClass.authProviderEndpoints,
        });
        this.authorization = OAuthClass.genAuthorization(url);
    }

    /** Authorisation URL for a state created by the gateway. */
    public authorizationUrl(state: string): string {
        return this.code.authorizeURL({ ...this.authorization, state });
    }

    /**
     * The function generates authorization parameters for a GitHub OAuth
     * authentication flow.
     * @param {string} url - The `url` parameter is a string that represents the
     * base URL of your application. It is used to construct the `redirect_uri`
     * parameter, which is the URL that the user will be redirected to after they
     * authorize the application.
     * @param {number} userId - The `userId` parameter is the unique identifier of
     * the user for whom the authorization is being generated. It is used to create
     * a unique state value for the authorization process.
     * @returns an object of type `IAuthParams`.
     */
    private static genAuthorization(url: string): Omit<IAuthParams, "state"> {
        const redirect_uri: string = `${url}/providers/github/callback`;
        return {
            redirect_uri,
            scope: OAuthClass.scopes,
        };
    }

    /** Exchanges the authorisation code for the tokens of the given user. */
    public async getToken(
        code: string,
        userId: number,
    ): Promise<AddedProvider> {
        const result = await this.code.getToken({
            code,
            redirect_uri: this.authorization.redirect_uri,
            scope: this.authorization.scope,
        });
        const accessToken = result.token.access_token as string;
        return {
            accessToken,
            refreshToken: result.token.refresh_token as string,
            userId,
            accountId: await this.getAccountLogin(accessToken),
            expiresAt: result.token.expires_at
                ? new Date(result.token.expires_at as string).toISOString()
                : expiresInSeconds(result.token.expires_in),
        };
    }

    /** Login of the linked GitHub account (best effort: null if it cannot be read). */
    private async getAccountLogin(accessToken: string): Promise<string | null> {
        try {
            const { data } = await lastValueFrom(
                this.httpService.get(this.infoTokensPath, {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        Accept: "application/vnd.github+json",
                    },
                }),
            );
            return typeof data?.login === "string" ? data.login : null;
        } catch (error) {
            this.logger.warn(
                `Could not read the GitHub account login: ${error?.message ?? error}`,
            );
            return null;
        }
    }

    /**
     * The function refreshes access and refresh tokens for a provider entity using
     * an HTTP POST request.
     * @param {ProviderEntity} providerEntity - The `providerEntity` parameter is an
     * object of type `ProviderEntity`. It contains information about the provider,
     * such as access token, refresh token, and other relevant data.
     * @returns a Promise that resolves to a ProviderEntity object.
     */
    /**
     * New tokens from the refresh token (GitHub apps with expiring tokens).
     * REFRESH_REVOKED when GitHub rejects the refresh token (bad_refresh_token);
     * other errors are thrown. The secrets are sent in the body, not in the URL.
     */
    public async refreshTokens(
        providerEntity: ProviderEntity,
    ): Promise<ProviderEntity | RefreshRevoked> {
        const body = new URLSearchParams({
            client_id: process.env.GH_CLIENT_ID ?? "",
            client_secret: process.env.GH_CLIENT_SECRET ?? "",
            refresh_token: providerEntity.refreshToken ?? "",
            grant_type: "refresh_token",
        }).toString();
        const { data } = await lastValueFrom(
            this.httpService.post(this.refreshTokensPath, body, {
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            }),
        );
        if (data?.error === "bad_refresh_token") return REFRESH_REVOKED;
        if (data?.error || !data?.access_token) {
            throw new Error(
                `GitHub refresh failed: ${data?.error ?? "no access token"}`,
            );
        }
        return {
            ...providerEntity,
            accessToken: data.access_token,
            refreshToken: data.refresh_token ?? providerEntity.refreshToken,
            expiresAt: expiresInSeconds(data.expires_in),
        };
    }
}
