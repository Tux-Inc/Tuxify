/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: entity.mock.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Mock for entity

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import { IsString, IsUUID, Length, Matches } from "class-validator";
import { randomUUID } from "crypto";
import { NAME_REGEX } from "../../consts/regex.const.js";

/* The EntityMock class represents an entity with an id and a name, with
validation rules for the name property. */
export class EntityMock {
    @IsString()
    @IsUUID(4)
    public id: string;

    @IsString()
    @Length(3, 100)
    @Matches(NAME_REGEX, {
        message: "name must not have special characters",
    })
    public name: string;

    /**
     * The constructor function initializes an object with a unique id and a given
     * name.
     * @param {string} name - The "name" parameter is a string that represents the
     * name of an object or entity.
     */
    constructor(name: string) {
        this.id = randomUUID();
        this.name = name;
    }
}
