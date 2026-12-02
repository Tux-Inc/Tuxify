// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.

/* The code is defining an interface called `IRadioProps` in TypeScript. */
export interface IRadioProps {
    name: string;
    value: string;
    label: string;
    icon?: string;
    click: () => void;
}
