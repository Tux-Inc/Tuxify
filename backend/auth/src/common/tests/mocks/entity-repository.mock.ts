/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: entity-repository.mock.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Mock for entity repository

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

/* Mock of an EntityRepository, limited to what CommonService uses: the EntityManager behind the repository. */
export class EntityRepositoryMock {
    public readonly em = {
        persist: jest.fn(),
        flush: jest.fn(),
        remove: jest.fn(),
    };
    getEntityManager = () => this.em;

    constructor() {
        this.em.remove.mockReturnValue(this.em);
    }
}
