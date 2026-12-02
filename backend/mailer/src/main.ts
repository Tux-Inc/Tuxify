// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { NestFactory } from "@nestjs/core";
import { MailerWrapperModule } from "./mailer-wrapper.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { natsConnection } from "@tuxify/common";

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        MailerWrapperModule,
        {
            snapshot: true,
            transport: Transport.NATS,
            options: {
                ...natsConnection(),
            },
        },
    );
    await app.listen();
}

bootstrap();
