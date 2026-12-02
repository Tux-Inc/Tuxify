// SPDX-License-Identifier: LGPL-3.0-or-later
// Copyright (c) 2023 Tux Inc.

import { serviceTestConfig } from "../../vitest.shared.mts";

export default serviceTestConfig({
    include: ["src/**/*.spec.ts"],
    setupFiles: ["test/setup-env.ts"],
});
