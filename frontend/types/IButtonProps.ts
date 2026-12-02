/*
SPDX-License-Identifier: MIT
File Name: IButtonProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the button props component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IButtonProps` in TypeScript. An
interface in TypeScript is a way to define the shape or structure of an object. */
export interface IButtonProps {
    text: string;
    type: "primary" | "secondary" | "danger" | "warning" | "success" | "info";
    outlined?: boolean;
    size?: "small" | "medium" | "large";
    state?: "idle" | "loading" | "disabled";
    icon?: string;
    iconPosition?: "left" | "right";
    tooltip?: string;
    customClass?: string;
    onClick?: () => void;
}
