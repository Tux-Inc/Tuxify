/*
SPDX-License-Identifier: MIT
File Name: action-reaction-input.dto.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: The `ActionReactionInput` class represents an input field with properties for
Copyright (c) 2023 Tux Inc.
*/

import * as process from "process";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProvidersService } from "./providers.service.js";
import { ProviderEntity } from "./entities/provider.entity.js";
import { ProvidersController } from "./providers.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";
import { HealthController } from "./health.controller.js";
import { CatalogService } from "./catalog.service.js";
import { InitialSchema1764633600000 } from "./migrations/1764633600000-InitialSchema.js";

@Module({
    imports: [
        TypeOrmModule.forRoot({
            type:
                (process.env.NESTSV_PROVIDERS_POSTGRES_TYPE as any) ||
                "postgres",
            host: process.env.NESTSV_PROVIDERS_POSTGRES_HOST || "localhost",
            port: parseInt(
                process.env.NESTSV_PROVIDERS_POSTGRES_PORT || "5432",
            ),
            username: process.env.NESTSV_PROVIDERS_POSTGRES_USER || "postgres",
            password:
                process.env.NESTSV_PROVIDERS_POSTGRES_PASSWORD || "postgres",
            database: process.env.NESTSV_PROVIDERS_POSTGRES_DB || "postgres",
            entities: [ProviderEntity],
            // The schema comes from the migrations, applied at start (one replica);
            // synchronize altered the tables from the entities at every start.
            synchronize: false,
            migrations: [InitialSchema1764633600000],
            migrationsRun: true,
        }),
        TypeOrmModule.forFeature([ProviderEntity]),
        ClientsModule.register([
            {
                name: "NATS_CLIENT",
                transport: Transport.NATS,
                options: {
                    ...natsConnection(),
                },
            },
        ]),
    ],
    controllers: [HealthController, ProvidersController],
    providers: [ProvidersService, CatalogService],
})

/* The ProvidersModule class is exported. */
export class ProvidersModule {}
