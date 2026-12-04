[Français](../fr/Regles-de-code.md) · **English**

# Coding guidelines

## Intro

These are Tuxify coding guidelines.

Two tools apply part of them for you, from the repository root (one
configuration for the backend services and `common`):

| Tool | Configuration | Commands |
| --- | --- | --- |
| [Prettier](https://prettier.io) | [`.prettierrc`](../../.prettierrc) | `pnpm format` (writes), `pnpm format:check` (CI) |
| [ESLint](https://eslint.org) | [`eslint.config.mjs`](../../eslint.config.mjs) (recommended rules of ESLint and typescript-eslint) | `pnpm lint` (CI) |

When a rule below says *(Prettier)* or *(ESLint)*, the tool checks it: run it
rather than fixing by hand. The CI refuses a pull request that does not pass
them. The frontend is not covered by these tools yet: follow the same rules
there by hand.

## Indentation

We use spaces, not tabs: 4 spaces *(Prettier)*.

## Names

- Use PascalCase for `type` names (classes, interfaces, types, enums)
- Use UPPER_SNAKE_CASE for `enum` values and module constants
  (`TokenTypeEnum.ACCESS`, `FLOW_EVENTS_STREAM`)
- Use camelCase for `function` and `method` names
- Use camelCase for `property` names and `local variables`
- Use whole words in names when possible
- Prefix with `_` a parameter or variable that is deliberately unused
  *(ESLint)*

## Types

- Do not introduce new `types` or `values` to the global namespace
- Do not export `types` or `functions` unless you need to share them across
  multiple components
- What several services share goes in `@tuxify/common`: types, Zod schemas,
  provider manifests, NATS helpers
- Data coming from outside (HTTP body, query, webhook) is checked by a Zod
  schema of `common/src/schemas` in the gateway, and by class-validator in
  auth

## Comments

- Use TSDoc style comments (`/** ... */`) for `functions`, `interfaces`,
  `enums`, and `classes`
- Say why, not what: the code already says what
- Every source file starts with its SPDX licence identifier:

```ts
// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.
```

(`LGPL-3.0-or-later` in `backend/auth`.)

## Strings

- Use "double quotes" for every string *(Prettier)*; template literals
  (`` `...${value}` ``) when a value is inserted
- All strings visible to the user need to be externalized (localized): in the
  frontend, in `app/locales/en.json` and `app/locales/fr.json`, never written
  in a component

## Style

- Use arrow functions `=>` over anonymous function expressions
- Always surround arrow function parameters with parentheses *(Prettier)*:

```typescript
(x) => x + x
(x, y) => x + y
<T>(x: T, y: T) => x === y
```

- Always surround loop and conditional bodies with curly braces, except a
  one-line `if` that only does `return`, `throw` or `continue`:

```typescript
if (!isProviderName(value)) throw new NotFoundException("Unknown provider");

for (const step of steps) {
    if (step.type !== "reaction") continue;
    run(step);
}
```

- Open curly braces always go on the same line as whatever necessitates them
  *(Prettier)*
- Parenthesized constructs have no surrounding whitespace. A single space
  follows commas, colons, and semicolons in those constructs *(Prettier)*.
  For example:

```typescript
for (let i = 0, n = str.length; i < 10; i++) {
    if (x < 10) {
        foo();
    }
}

function f(x: number, y: string): void {}
```

- Trailing commas wherever possible *(Prettier)*

## Modules

- ES modules everywhere (`"type": "module"`): relative imports end with
  `.js`, even from a `.ts` file (`import { X } from "./x.js";`)
- Type-only imports use `import type`
- Dependencies shared by several packages take their version from the pnpm
  catalog (`"zod": "catalog:"` in `package.json`, version in
  `pnpm-workspace.yaml`)
