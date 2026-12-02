/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: email-config.interface.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Email config interface

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* The `IEmailAuth` interface defines the structure of an email authentication
object. It has two properties: `user` and `pass`, both of which are of type
string. This interface is used as a property in the `IEmailConfig` interface to
provide authentication details for an email configuration. */
interface IEmailAuth {
    user: string;
    pass: string;
}

/* The `export interface IEmailConfig` is defining an interface in TypeScript
called `IEmailConfig`. This interface specifies the structure of an email
configuration object. It has four properties: */
export interface IEmailConfig {
    host: string;
    port: number;
    secure: boolean;
    auth: IEmailAuth;
}
