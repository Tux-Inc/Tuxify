// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnApplicationShutdown,
} from "@nestjs/common";
import {
    ActionReactionService,
    PROVIDER_NAMES,
    ProvidersCatalog,
} from "@tuxify/common";

/**
 * Catalog of the running providers: watches the NATS KV bucket where each
 * provider service writes its manifest when it starts.
 */
@Injectable()
export class CatalogService
    implements OnApplicationBootstrap, OnApplicationShutdown
{
    private readonly logger = new Logger(CatalogService.name);
    private readonly catalog = new ProvidersCatalog(PROVIDER_NAMES);

    onApplicationBootstrap(): void {
        void this.catalog.start((error) =>
            this.logger.warn(
                `Cannot watch the providers catalog yet (${error instanceof Error ? error.message : String(error)}), retrying`,
            ),
        );
    }

    onApplicationShutdown(): void {
        this.catalog.stop();
    }

    /** Providers that published their manifest, in the declared order. */
    entries(): ActionReactionService[] {
        return this.catalog.entries();
    }
}
