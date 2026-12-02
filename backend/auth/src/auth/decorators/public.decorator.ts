// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Afonso Barracha
// Copyright (c) 2023 Tux Inc.

import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
