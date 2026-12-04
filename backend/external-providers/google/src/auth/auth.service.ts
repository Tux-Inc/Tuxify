/*
SPDX-License-Identifier: MIT
File Name: auth.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Auth service for Auth service logic and routes definition
Copyright (c) 2023 Tux Inc.
*/

import { HttpService } from "@nestjs/axios";
import { OAuthClass } from "./classes/oauth.class.js";
import { Injectable, Logger } from "@nestjs/common";
import { RpcException } from "@nestjs/microservices";
import {
    AddProvider,
    AddProviderCallback,
    AddedProvider,
    IClient,
    ProviderEntity,
    RefreshRevoked,
} from "@tuxify/common";

@Injectable()
export class AuthService {
    private readonly logger: Logger = new Logger(AuthService.name);

    constructor(public readonly httpService: HttpService) {}

    /** Authorisation URL for the OAuth state created by the gateway. */
    async addProvider(addProvider: AddProvider): Promise<string> {
        if (!addProvider.state) throw new RpcException("Missing OAuth state");
        this.logger.log("Sending authentication URL to client");
        return this.oauth().authorizationUrl(addProvider.state);
    }

    /** The gateway has verified the state: the user comes from the callback message. */
    async addProviderCallback(
        addProviderCallback: AddProviderCallback,
    ): Promise<AddedProvider> {
        this.logger.log("Callback received from Google");
        const { code, userId } = addProviderCallback;
        if (!code || !Number.isSafeInteger(userId)) {
            throw new RpcException("Invalid Google callback");
        }
        const tokensUser: AddedProvider = await this.oauth().getToken(
            code,
            userId,
        );
        this.logger.log(
            `Tokens received from Google for user ${tokensUser.userId}`,
        );
        return tokensUser;
    }

    async refreshTokens(
        providerEntity: ProviderEntity,
    ): Promise<ProviderEntity | RefreshRevoked> {
        return await this.oauth().refreshTokens(providerEntity);
    }

    /** A new instance per call, so that no OAuth data is shared between users. */
    private oauth(): OAuthClass {
        const client: IClient = {
            id: process.env.GOOGLE_CLIENT_ID,
            secret: process.env.GOOGLE_CLIENT_SECRET,
        };
        return new OAuthClass(
            client,
            process.env.API_BASE_URL,
            this.httpService,
        );
    }
}
