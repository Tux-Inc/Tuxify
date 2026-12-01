/*
File Name: response.mock.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Mock for response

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
