// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { NestFactory } from "@nestjs/core";
import { GoogleModule } from "./google.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

/**
 * The function creates a microservice using the GoogleModule and NATS transport,
 * and listens for incoming requests.
 */
async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        GoogleModule,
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
