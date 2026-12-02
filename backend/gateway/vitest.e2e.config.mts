// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

import { serviceTestConfig } from "../../vitest.shared.mts";

export default serviceTestConfig({
    include: ["test/**/*.e2e-spec.ts"],
});
