// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { BadRequestException, PipeTransform } from "@nestjs/common";
import type { ZodType } from "zod";

/**
 * Validates a body or a query with a schema of @tuxify/common and returns
 * the parsed value (unknown fields removed). Errors keep the format of
 * Nest's ValidationPipe: 400 with one message per problem.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
    constructor(private readonly schema: ZodType<T>) {}

    transform(value: unknown): T {
        const result = this.schema.safeParse(value);
        if (result.success) return result.data;
        throw new BadRequestException(
            result.error.issues.map((issue) =>
                issue.path.length
                    ? `${issue.path.join(".")}: ${issue.message}`
                    : issue.message,
            ),
        );
    }
}
