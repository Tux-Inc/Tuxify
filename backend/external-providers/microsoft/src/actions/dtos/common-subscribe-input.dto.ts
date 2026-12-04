/*
SPDX-License-Identifier: MIT
File Name: common-subscribe-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: DTO for common subscribe input

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `CommonSubscribeInput` with a generic
type `T`. The interface has two properties: `userId` of type `number` and
`input` of type `T`. This interface is used to represent the input for a common
subscribe operation, where `userId` is the ID of the user and `input` is the
data specific to the subscription. The generic type `T` allows flexibility in
the type of `input` that can be provided. */
export interface CommonSubscribeInput<T> {
    userId: number;
    input: T;
}
