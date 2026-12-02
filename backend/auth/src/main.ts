/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: main.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Main file of the authentication microservice

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import {
    FastifyAdapter,
    NestFastifyApplication,
} from "@nestjs/platform-fastify";
import * as process from "process";
import fastifyCors from "@fastify/cors";
import { AppModule } from "./app.module";
import { MikroORM } from "@mikro-orm/core";
import { NestFactory } from "@nestjs/core";
import fastifyCookie from "@fastify/cookie";
import fastifyHelmet from "@fastify/helmet";
import { ConfigService } from "@nestjs/config";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import {
    RequestIdInterceptor,
    ServiceLogger,
    connectNatsMicroservice,
    trustProxySetting,
} from "@tuxify/common";

/**
 * The `bootstrap` function sets up a Nest.js application with Fastify as the
 * server, configures various plugins and middleware, sets up Swagger
 * documentation, connects to a NATS microservice, and starts the application
 * listening on a specified port.
 */
/** TRUST_PROXY for Fastify: "N" (number of proxies) becomes a hop check. */
function fastifyTrustProxy() {
    const setting = trustProxySetting();
    if (typeof setting === "number") {
        return (_address: string, hop: number) => hop < setting;
    }
    return setting ?? false;
}

async function bootstrap() {
    const app = await NestFactory.create<NestFastifyApplication>(
        AppModule,
        // client IP from X-Forwarded-For behind the ingress (rate limits)
        new FastifyAdapter({ trustProxy: fastifyTrustProxy() }),
        {
            logger: new ServiceLogger("auth"),
            // dependency graph for Nest Devtools, kept in memory: only when asked for
            snapshot: process.env.NEST_DEVTOOLS === "true",
        },
    );
    const whitelist = (
        process.env.CORS_ORIGINS ||
        "http://localhost:8080,https://tuxify.tux-inc.com"
    )
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
    const configService = app.get(ConfigService);
    app.register(fastifyCookie, {
        secret: configService.get<string>("COOKIE_SECRET"),
    });
    app.register(fastifyHelmet);
    app.register(fastifyCors, {
        credentials: true,
        origin: whitelist,
    });
    // correlation id of the HTTP requests (sent by the client or created)
    app.useGlobalInterceptors(new RequestIdInterceptor());
    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
        }),
    );

    // API documentation only when asked for (local development), not in production.
    if (process.env.SWAGGER_ENABLED === "true") {
        const swaggerConfig = new DocumentBuilder()
            .setTitle("Tuxify Authentication API")
            .setDescription("OAuth2.0 authentication API microservice")
            .setVersion("1.0.0")
            .addBearerAuth()
            .addTag("Authentication API")
            .build();
        const document = SwaggerModule.createDocument(app, swaggerConfig);
        SwaggerModule.setup("api/docs", app, document);
    }

    // NATS microservice, with the correlation id of the incoming messages
    connectNatsMicroservice(app);

    // Bring the database schema up to date before serving (one replica). The
    // tests use an in-memory SQLite database whose schema they create directly.
    if (process.env.AUTH_DB_DRIVER !== "sqlite") {
        await app.get(MikroORM).getMigrator().up();
    }

    app.startAllMicroservices();

    await app.listen(
        configService.get<number>("port"),
        configService.get<boolean>("testing") ? "0.0.0.0" : "0.0.0.0",
    );
}

bootstrap();
