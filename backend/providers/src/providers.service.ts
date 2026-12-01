/*
File Name: providers.service.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: The ProvidersService class is responsible for managing providers,
             including retrieving provider information for a user, updating or
             creating provider tokens, refreshing tokens, adding new providers,
             and handling provider callbacks.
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

import { Repository } from "typeorm";
import { lastValueFrom, Observable } from "rxjs";
import { InjectRepository } from "@nestjs/typeorm";
import {
    ActionReactionService,
    AddProvider,
    AddProviderCallback,
    AddedProvider,
    FindProviderByAccount,
    ProviderRequestTokens,
    RefreshRevoked,
    RemoveProvider,
    isRefreshRevoked,
} from "@tuxify/common";
import {
    Inject,
    Injectable,
    Logger,
    OnApplicationBootstrap,
} from "@nestjs/common";
import { ProviderEntity } from "./entities/provider.entity";
import { ClientProxy, RpcException } from "@nestjs/microservices";
import { LocalUserProviderTokens } from "./events/local-user-provider-tokens.event";

/* The `ProvidersService` class is responsible for managing providers, including
retrieving provider information for a user, updating or creating provider
tokens, refreshing tokens, adding new providers, and handling provider
callbacks. */
@Injectable()
export class ProvidersService implements OnApplicationBootstrap {
    private readonly logger: Logger = new Logger(ProvidersService.name);

    /**
     * The constructor function initializes the providersRepository and natsClient
     * variables.
     * @param providersRepository - The `providersRepository` parameter is an
     * instance of the `Repository` class from the TypeORM library. It is used to
     * interact with the database and perform CRUD operations on the
     * `ProviderEntity` table.
     * @param {ClientProxy} natsClient - The `natsClient` parameter is an instance
     * of the `ClientProxy` class, which is used to communicate with a NATS server.
     * It is injected using the `@Inject('NATS_CLIENT')` decorator, which means that
     * the value of `NATS_CLIENT` is provided by the
     */
    constructor(
        @InjectRepository(ProviderEntity)
        private providersRepository: Repository<ProviderEntity>,
        @Inject("NATS_CLIENT") private readonly natsClient: ClientProxy,
    ) {}

    /**
     * The provider services publish their catalog when they start; ask for it
     * too, in case they started before this service.
     */
    onApplicationBootstrap(): void {
        this.natsClient.emit("providers.catalog.request", {});
    }

    /**
     * The function retrieves the providers associated with a user and returns an
     * array of provider information, indicating whether each provider is connected
     * or not.
     * @param {number} userId - The user ID is a number that identifies a specific
     * user. It is used to retrieve the providers associated with that user.
     * @param {ActionReactionService[]} availableProviders - An array of objects
     * representing available providers. Each object has the following properties:
     * @returns an array of ActionReactionService objects.
     */
    async getProvidersForUser(
        userId: number,
        availableProviders: ActionReactionService[],
    ): Promise<ActionReactionService[]> {
        const userProviders: ProviderEntity[] =
            await this.providersRepository.find({ where: { userId } });
        const userProvidersInfos: ActionReactionService[] = [];
        for (const availableProvider of availableProviders) {
            const userProvider: ProviderEntity = userProviders.find(
                (userProvider) =>
                    userProvider.provider === availableProvider.name,
            );
            if (userProvider) {
                userProvidersInfos.push({
                    ...availableProvider,
                    isConnected: true,
                });
            } else {
                userProvidersInfos.push({
                    ...availableProvider,
                    isConnected: false,
                });
            }
        }
        return userProvidersInfos;
    }

    /**
     * The function updates or creates a provider entity for a user with the given
     * local user provider tokens.
     * @param {LocalUserProviderTokens} localUserProviderTokens - An object
     * containing the following properties:
     * @returns a Promise that resolves to void.
     */
    async updateOrCreate(
        localUserProviderTokens: LocalUserProviderTokens,
    ): Promise<void> {
        const {
            provider,
            userId,
            accessToken,
            refreshToken,
            accountId,
            expiresAt,
        } = localUserProviderTokens;
        const existingProvider: ProviderEntity =
            await this.providersRepository.findOne({
                where: {
                    provider,
                    userId,
                },
            });
        if (existingProvider) {
            existingProvider.accessToken = accessToken;
            existingProvider.refreshToken = refreshToken;
            existingProvider.accountId =
                accountId ?? existingProvider.accountId;
            existingProvider.expiresAt = expiresAt ? new Date(expiresAt) : null;
            await this.providersRepository.save(existingProvider);
            this.logger.log(`Provider ${provider} updated for user ${userId}`);
            return;
        }
        const newProvider: ProviderEntity = new ProviderEntity();
        newProvider.provider = provider;
        newProvider.userId = userId;
        newProvider.accessToken = accessToken;
        newProvider.refreshToken = refreshToken;
        newProvider.accountId = accountId ?? null;
        newProvider.expiresAt = expiresAt ? new Date(expiresAt) : null;
        await this.providersRepository.save(newProvider);
        this.logger.log(`New provider ${provider} added for user ${userId}`);
    }

    /**
     * The function `getTokens` retrieves tokens for a specific provider and user,
     * and refreshes the tokens if they are found.
     * @param {ProviderRequestTokens} providerRequestedTokens - An object that
     * contains the requested tokens for a provider and user. It has two properties:
     * @returns a Promise that resolves to a ProviderEntity object.
     */
    async getTokens(
        providerRequestedTokens: ProviderRequestTokens,
    ): Promise<ProviderEntity> {
        const { provider, userId } = providerRequestedTokens;
        const tokens: ProviderEntity = await this.providersRepository.findOne({
            where: { provider, userId },
        });
        if (!tokens) {
            this.logger.error(
                `No tokens found for provider ${provider} and user ${userId}`,
            );
            throw new RpcException(
                `No tokens found for provider ${provider} and user ${userId}`,
            );
        }
        return await this.refreshTokens(tokens);
    }

    /**
     * Tokens of every user linked to this provider. A user whose tokens cannot be
     * refreshed right now is skipped (and logged) instead of failing the whole list.
     */
    async getAllTokens(provider: string): Promise<ProviderEntity[]> {
        const userProviderEntities: ProviderEntity[] =
            await this.providersRepository.find({ where: { provider } });
        const refreshed: ProviderEntity[] = [];
        for (const userProviderEntity of userProviderEntities) {
            try {
                refreshed.push(await this.refreshTokens(userProviderEntity));
            } catch (error) {
                this.logger.warn(
                    `Skipping ${provider} for user ${userProviderEntity.userId}: ${error?.message ?? error}`,
                );
            }
        }
        return refreshed;
    }

    /**
     * Asks the provider for new tokens. The link is only removed when the provider
     * says that the refresh token is revoked (REFRESH_REVOKED); any other failure
     * (network, provider down, unexpected answer) is reported and the link is kept.
     */
    private async refreshTokens(
        providerEntity: ProviderEntity,
    ): Promise<ProviderEntity> {
        const { provider, userId } = providerEntity;
        if (!providerEntity.refreshToken) {
            // e.g. GitHub tokens that do not expire: nothing to refresh
            return providerEntity;
        }
        if (ProvidersService.isStillValid(providerEntity.expiresAt)) {
            // the access token is still valid: no call to the provider, no write
            return providerEntity;
        }
        this.logger.log(
            `Refreshing tokens for provider ${provider} and user ${userId}`,
        );
        const result: ProviderEntity | RefreshRevoked = await lastValueFrom(
            this.natsClient.send(
                `provider.${provider}.refresh`,
                providerEntity,
            ),
        );
        if (isRefreshRevoked(result)) {
            this.logger.warn(
                `Refresh token revoked for provider ${provider} and user ${userId}: removing the link`,
            );
            await this.providersRepository.delete({ id: providerEntity.id });
            throw new RpcException(
                `The ${provider} account of user ${userId} must be linked again`,
            );
        }
        if (!result?.accessToken) {
            throw new RpcException(
                `Could not refresh the tokens of provider ${provider} for user ${userId}`,
            );
        }
        this.logger.log(
            `Tokens refreshed for provider ${provider} and user ${userId}`,
        );
        return await this.providersRepository.save({
            ...providerEntity,
            accessToken: result.accessToken,
            // some providers (Google) only return a new refresh token from time to time
            refreshToken: result.refreshToken ?? providerEntity.refreshToken,
            expiresAt: result.expiresAt ? new Date(result.expiresAt) : null,
        });
    }

    /** Margin before expiry: a token about to expire is refreshed before being used. */
    private static readonly REFRESH_MARGIN_MS = 5 * 60 * 1000;

    private static isStillValid(
        expiresAt: Date | string | null | undefined,
        now = Date.now(),
    ): boolean {
        if (!expiresAt) return false;
        return (
            new Date(expiresAt).getTime() - now >
            ProvidersService.REFRESH_MARGIN_MS
        );
    }

    /**
     * The function `addProvider` sends a request to add a provider and returns a
     * promise that resolves to a string.
     * @param {AddProvider} addProvider - The `addProvider` parameter is an object
     * of type `AddProvider`. It contains the following properties:
     * @returns The function `addProvider` returns a Promise that resolves to a
     * string.
     */
    async addProvider(addProvider: AddProvider): Promise<string> {
        this.logger.log(`Requesting adding ${addProvider.provider} provider`);
        try {
            const responseObservable: Observable<string> = this.natsClient.send(
                `provider.${addProvider.provider}.add`,
                addProvider,
            );
            return await lastValueFrom(responseObservable);
        } catch (err) {
            this.logger.error(err);
            throw new RpcException(
                `Provider ${addProvider.provider} is not available`,
            );
        }
    }

    /**
     * Finishes a linking: waits for the provider to exchange the code, stores the
     * tokens, then sends the user back to the frontend with ?linked=<provider>, or
     * ?error=<provider> when something failed (B6: the redirect used to happen
     * before the exchange, and errors were ignored).
     */
    async addProviderCallback(
        addProviderCallback: AddProviderCallback,
    ): Promise<string> {
        const { provider } = addProviderCallback;
        try {
            const addedProvider: AddedProvider = await lastValueFrom(
                this.natsClient.send(
                    `provider.${provider}.add.callback`,
                    addProviderCallback,
                ),
            );
            await this.updateOrCreate({
                provider,
                userId: addedProvider.userId,
                accessToken: addedProvider.accessToken,
                refreshToken: addedProvider.refreshToken,
                accountId: addedProvider.accountId,
                expiresAt: addedProvider.expiresAt,
            });
            this.logger.log(
                `Provider ${provider} added for user ${addedProvider.userId}`,
            );
            this.natsClient.emit(
                `provider.${provider}.add.callback.success`,
                addedProvider,
            );
            return ProvidersService.callbackRedirect("linked", provider);
        } catch (error) {
            this.logger.error(
                `Linking ${provider} failed: ${error?.message ?? error}`,
            );
            return ProvidersService.callbackRedirect("error", provider);
        }
    }

    /**
     * Link (with fresh tokens) of a provider account, or null when no user linked
     * it. Used to route incoming notifications, which only identify the account.
     */
    async findByAccount(
        request: FindProviderByAccount,
    ): Promise<ProviderEntity | null> {
        const { provider, accountId } = request;
        if (!accountId) return null;
        const entity = await this.providersRepository.findOne({
            where: { provider, accountId },
        });
        return entity ? await this.refreshTokens(entity) : null;
    }

    /** Removes the link between a user and a provider. */
    async removeProvider(removeProvider: RemoveProvider): Promise<string> {
        const { provider, userId } = removeProvider;
        const result = await this.providersRepository.delete({
            provider,
            userId,
        });
        if (!result.affected) {
            throw new RpcException(
                `No ${provider} account linked for user ${userId}`,
            );
        }
        this.logger.log(`Provider ${provider} removed for user ${userId}`);
        return `${provider} has been disconnected`;
    }

    private static callbackRedirect(
        status: "linked" | "error",
        provider: string,
    ): string {
        const url = new URL(process.env.NESTSV_PROVIDERS_CALLBACK_REDIRECT);
        url.searchParams.set(status, provider);
        return url.toString();
    }
}
