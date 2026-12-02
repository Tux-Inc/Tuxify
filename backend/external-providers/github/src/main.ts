// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { NestFactory } from "@nestjs/core";
import { GithubModule } from "./github.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        GithubModule,
        {
            transport: Transport.NATS,
            options: {
                ...natsConnection(),
            },
        },
    );
    await app.listen();
}

bootstrap();
