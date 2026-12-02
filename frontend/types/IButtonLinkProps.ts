/*
SPDX-License-Identifier: MIT
File Name: IButtonLinkProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the button link props component

Copyright (c) 2023 Tux Inc.
*/

/* The code is defining an interface called `IButtonLinkProps` in TypeScript. An
interface in TypeScript is a way to define the shape or structure of an object. */
export interface IButtonLinkProps {
    text?: string;
    icon?: string;
    size?: "small" | "medium" | "large";
    iconPosition?: "left" | "right";
    tooltip?: string;
    customClass?: string;
    onClick: () => void;
}
