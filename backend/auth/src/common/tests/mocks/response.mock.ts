/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: response.mock.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Mock for response

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { FastifyReply } from "fastify";

/* The ResponseMock class is a mock implementation of the response object in
TypeScript, with various methods that can be chained together for testing
purposes. */
class ResponseMock {
    public cookie = jest.fn().mockReturnThis();
    /** Fastify alias of cookie(), used by the refresh cookie helpers. */
    public setCookie = this.cookie;
    public clearCookie = jest.fn().mockReturnThis();
    public status = jest.fn().mockReturnThis();
    public header = jest.fn().mockReturnThis();
    public send = jest.fn().mockReturnThis();
}

/**
 * The function creates a mock response object for Fastify.
 */
export const createResponseMock = (): FastifyReply =>
    new ResponseMock() as unknown as FastifyReply;
