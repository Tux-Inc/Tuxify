/*
 * SPDX-License-Identifier: MIT
 * File Name: auth.controller.ts
 * Author: neptos
 * Creation Date: 2023
 *
 * Copyright (c) 2023 Tux Inc. (backend)
 *
 */

import { Controller } from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import {
    AddProvider,
    AddProviderCallback,
    AddedProvider,
    ProviderEntity,
    RefreshRevoked,
} from "@tuxify/common";
import { MessagePattern, Payload, RpcException } from "@nestjs/microservices";

/* The AuthController class handles authentication-related requests and
communicates with the AuthService to perform the necessary operations. */
@Controller("auth")
export class AuthController {
    /**
     * The constructor function takes an instance of the AuthService class as a
     * parameter and assigns it to the private readonly authService property.
     * @param {AuthService} authService - The `authService` parameter is of type
     * `AuthService` and is marked as `private` and `readonly`. This means that it
     * is a private property of the class and cannot be modified once it is
     * assigned a value. The `AuthService` is likely a service or class that
     * handles authentication-related functionality
     */
    constructor(private readonly authService: AuthService) {}

    @MessagePattern("provider.google.add")
    /**
     * The addProvider function is an asynchronous function that takes an
     * AddProvider payload and returns a Promise that resolves to a string or
     * void.
     * @param {AddProvider} addProvider - The `addProvider` parameter is of type
     * `AddProvider`, which is the payload containing the information needed to
     * add a provider.
     * @returns The `addProvider` method is returning a `Promise` that resolves to
     * a `string` or `void`.
     */
    async addProvider(
        @Payload() addProvider: AddProvider,
    ): Promise<string | void> {
        try {
            return await this.authService.addProvider(addProvider);
        } catch (e) {
            throw new RpcException(e.message);
        }
    }

    @MessagePattern("provider.google.add.callback")
    /**
     * The function `addProviderCallback` is an asynchronous function that calls
     * the `addProviderCallback` method of the `authService` and returns the
     * result, or throws an exception if an error occurs.
     * @param {AddProviderCallback} addProviderCallback - The addProviderCallback
     * parameter is of type AddProviderCallback, which is an object containing the
     * necessary information for adding a provider callback.
     * @returns a Promise that resolves to an object of type AddedProvider.
     */
    async addProviderCallback(
        addProviderCallback: AddProviderCallback,
    ): Promise<AddedProvider> {
        try {
            return await this.authService.addProviderCallback(
                addProviderCallback,
            );
        } catch (e) {
            throw new RpcException(e.message);
        }
    }

    @MessagePattern("provider.google.refresh")
    /**
     * The function `refreshTokens` is an asynchronous function that takes a
     * `ProviderEntity` payload and calls the `refreshTokens` method of the
     * `authService` to refresh the tokens, and returns the updated
     * `ProviderEntity`. If an error occurs, it throws an `RpcException` with the
     * error message.
     * @param {ProviderEntity} providerEntity - The `providerEntity` parameter is
     * an object of type `ProviderEntity`. It is passed as a payload to the
     * `refreshTokens` method.
     * @returns a Promise that resolves to a ProviderEntity object.
     */
    async refreshTokens(
        @Payload() providerEntity: ProviderEntity,
    ): Promise<ProviderEntity | RefreshRevoked> {
        try {
            return await this.authService.refreshTokens(providerEntity);
        } catch (e) {
            throw new RpcException(e.message);
        }
    }
}
