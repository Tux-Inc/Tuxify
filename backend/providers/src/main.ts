// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { NestFactory } from "@nestjs/core";
import { ProvidersModule } from "./providers.module";
import { Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

/**
 * The function sets up a NestJS application with a microservice using NATS as the
 * transport and listens on a specified port.
 */
async function bootstrap() {
    const app = await NestFactory.create(ProvidersModule);
    app.connectMicroservice({
        transport: Transport.NATS,
        options: {
            ...natsConnection(),
        },
    });
    await app.startAllMicroservices();
    await app.listen(process.env.NESTSV_PROVIDERS_PORT || 3000);
}

bootstrap();
