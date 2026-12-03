// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

// Writes the OpenAPI document of the gateway: pnpm --filter @tuxify/gateway openapi
import { writeFileSync } from "node:fs";
import { buildOpenApiDocument } from "./openapi.js";

const target = process.argv[2] ?? "openapi.json";
writeFileSync(target, `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`);
console.log(`OpenAPI document written to ${target}`);
