// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Shared Vitest configuration of the backend services. SWC compiles the
// tests: NestJS dependency injection needs the decorator metadata
// (emitDecoratorMetadata), which esbuild, Vite's default, does not emit.
import swc from "unplugin-swc";
import { defineConfig, type ViteUserConfig } from "vitest/config";

export function serviceTestConfig(options: {
    /** test files, relative to the package */
    include: string[];
    setupFiles?: string[];
}): ViteUserConfig {
    return defineConfig({
        plugins: [
            swc.vite({
                jsc: {
                    parser: { syntax: "typescript", decorators: true },
                    transform: { legacyDecorator: true, decoratorMetadata: true },
                    target: "es2021",
                },
            }),
        ],
        test: {
            globals: true,
            environment: "node",
            include: options.include,
            setupFiles: options.setupFiles ?? [],
            // each file in its own process, like Jest (module state, timers)
            pool: "forks",
            testTimeout: 15000,
        },
    });
}
