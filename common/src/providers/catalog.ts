// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import type { KV, KvWatchEntry } from "@nats-io/kv";
import type { ActionReactionService } from "../action-reaction.js";
import { openKvBucket } from "../kv.js";
import {
    type ProviderManifest,
    toActionReactionService,
} from "./define-provider.js";

/**
 * Catalog of the running providers: each provider service writes its manifest
 * to this NATS KV bucket when it starts (key: provider name), and the
 * providers service watches the bucket. This replaced the catalog events
 * (heartbeat.providers.*, providers.catalog.request).
 */
export const PROVIDERS_CATALOG_BUCKET = "providers-catalog";

const openCatalog = (): Promise<KV> =>
    openKvBucket(PROVIDERS_CATALOG_BUCKET, { maxAgeMs: 0 });

/** Writes the manifest of a provider to the catalog (on startup). */
export async function publishProviderManifest(
    manifest: ProviderManifest,
    open: () => Promise<KV> = openCatalog,
): Promise<void> {
    const kv = await open();
    await kv.put(
        manifest.name,
        JSON.stringify(toActionReactionService(manifest)),
    );
}

/**
 * Live view of the catalog bucket. `entries()` lists the providers in the
 * order of `order` (the declared providers), ignoring unknown keys.
 */
export class ProvidersCatalog {
    private readonly providers = new Map<string, ActionReactionService>();
    private stopped = false;
    private stopWatch?: () => void;

    constructor(
        private readonly order: readonly string[],
        private readonly open: () => Promise<KV> = openCatalog,
    ) {}

    /** Applies one change of the bucket (also used by the tests). */
    apply(entry: Pick<KvWatchEntry, "key" | "operation" | "string">): void {
        if (!this.order.includes(entry.key)) return;
        if (entry.operation === "PUT") {
            this.providers.set(
                entry.key,
                JSON.parse(entry.string()) as ActionReactionService,
            );
        } else {
            this.providers.delete(entry.key);
        }
    }

    entries(): ActionReactionService[] {
        return this.order
            .map((name) => this.providers.get(name))
            .filter((provider) => provider !== undefined);
    }

    /**
     * Watches the bucket (current values first, then every change) until
     * stop(). Resolves once the watch runs; retries while NATS is not ready.
     */
    async start(
        onError: (error: unknown) => void = () => undefined,
    ): Promise<void> {
        while (!this.stopped) {
            try {
                const kv = await this.open();
                const watcher = await kv.watch();
                this.stopWatch = () => watcher.stop();
                void (async () => {
                    for await (const entry of watcher) this.apply(entry);
                })();
                return;
            } catch (error) {
                onError(error);
                await new Promise((resolve) => setTimeout(resolve, 5_000));
            }
        }
    }

    stop(): void {
        this.stopped = true;
        this.stopWatch?.();
    }
}

/**
 * Publishes the manifest of a provider when its service starts, trying again
 * every few seconds while NATS (JetStream) is not ready.
 */
export async function announceProvider(
    manifest: ProviderManifest,
    log: { log(message: string): void; warn(message: string): void },
    open: () => Promise<KV> = openCatalog,
    retryDelayMs = 5_000,
): Promise<void> {
    for (;;) {
        try {
            await publishProviderManifest(manifest, open);
            log.log(
                `Catalog of ${manifest.name} published (${PROVIDERS_CATALOG_BUCKET})`,
            );
            return;
        } catch (error) {
            log.warn(
                `Could not publish the catalog of ${manifest.name} (${error instanceof Error ? error.message : String(error)}), retrying`,
            );
            await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        }
    }
}
