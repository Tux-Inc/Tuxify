/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: config.schema.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Schema for the config file

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import Joi from "joi";

/* The code is defining a validation schema using the Joi library. The schema is
an object that specifies the expected structure and data types of the
configuration file. */
export const validationSchema = Joi.object({
    NESTSV_AUTH_ID: Joi.string().uuid({ version: "uuidv4" }).required(),
    NODE_ENV: Joi.string().required(),
    NESTSV_AUTH_PORT: Joi.number().required(),
    NESTSV_AUTH_DOMAIN: Joi.string().required(),
    NESTSV_AUTH_URL: Joi.string().uri().required(),
    POSTGRES_HOST: Joi.string().required(),
    POSTGRES_PORT: Joi.number().required(),
    POSTGRES_USER: Joi.string().required(),
    POSTGRES_PASSWORD: Joi.string().required(),
    POSTGRES_DB: Joi.string().required(),
    JWT_ACCESS_TIME: Joi.number().required(),
    JWT_CONFIRMATION_SECRET: Joi.string().required(),
    JWT_CONFIRMATION_TIME: Joi.number().required(),
    JWT_RESET_PASSWORD_SECRET: Joi.string().required(),
    JWT_RESET_PASSWORD_TIME: Joi.number().required(),
    JWT_REFRESH_SECRET: Joi.string().required(),
    JWT_REFRESH_TIME: Joi.number().required(),
    REFRESH_COOKIE: Joi.string().required(),
    COOKIE_SECRET: Joi.string().required(),
    JWT_ACCESS_PRIVATE_KEY: Joi.string().optional(),
    JWT_ACCESS_PRIVATE_KEY_FILE: Joi.string().optional(),
    JWT_ACCESS_PUBLIC_KEY: Joi.string().optional(),
    JWT_ACCESS_PUBLIC_KEY_FILE: Joi.string().optional(),
    NESTSV_AUTH_THROTTLE_TTL: Joi.number().required(),
    NESTSV_AUTH_THROTTLE_LIMIT: Joi.number().required(),
    MICROSOFT_CLIENT_ID: Joi.string().optional(),
    MICROSOFT_CLIENT_SECRET: Joi.string().optional(),
    GOOGLE_CLIENT_ID: Joi.string().optional(),
    GOOGLE_CLIENT_SECRET: Joi.string().optional(),
    FACEBOOK_CLIENT_ID: Joi.string().optional(),
    FACEBOOK_CLIENT_SECRET: Joi.string().optional(),
    GH_CLIENT_ID: Joi.string().optional(),
    GH_CLIENT_SECRET: Joi.string().optional(),
    OAUTH_APP_REDIRECT: Joi.string().uri().optional(),
    APPLE_CLIENT_ID: Joi.string().optional(),
    APPLE_TEAM_ID: Joi.string().optional(),
    APPLE_KEY_ID: Joi.string().optional(),
    APPLE_PRIVATE_KEY: Joi.string().optional(),
});
