/*
SPDX-License-Identifier: MIT
File Name: ITooltipProps.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Interface for the tooltip component

Copyright (c) 2023 Tux Inc.
*/

/**
 * The ITooltipProps type defines the properties for a tooltip component,
 * including text, visibility, position, and custom class.
 * @property {string} text - A string that represents the text content of the
 * tooltip.
 * @property {boolean} isVisible - This property determines whether the tooltip is
 * visible or not. If set to true, the tooltip will be displayed. If set to false,
 * the tooltip will be hidden.
 * @property {"top" | "bottom" | "left" | "right"} position - The "position"
 * property is used to specify the position of the tooltip relative to its target
 * element. It can have one of the following values:
 * @property {string} customClass - A string that represents a custom CSS class to
 * be applied to the tooltip component. This allows for custom styling of the
 * tooltip.
 */
export type ITooltipProps = {
    text?: string;
    isVisible?: boolean;
    position?: "top" | "bottom" | "left" | "right";
    customClass?: string;
};
