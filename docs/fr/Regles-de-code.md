**Français** · [English](../en/Coding-guidelines.md)

# Règles de code

## Intro

Voici les règles de code de Tuxify.

Deux outils en appliquent une partie pour vous, depuis la racine du dépôt
(une configuration pour les services backend et `common`) :

| Outil | Configuration | Commandes |
| --- | --- | --- |
| [Prettier](https://prettier.io) | [`.prettierrc`](../../.prettierrc) | `pnpm format` (écrit), `pnpm format:check` (CI) |
| [ESLint](https://eslint.org) | [`eslint.config.mjs`](../../eslint.config.mjs) (règles recommandées d'ESLint et de typescript-eslint) | `pnpm lint` (CI) |

Quand une règle ci-dessous indique *(Prettier)* ou *(ESLint)*, l'outil la
vérifie : lancez-le plutôt que de corriger à la main. La CI refuse une pull
request qui ne les passe pas. Le frontend n'est pas encore couvert par ces
outils : on y suit les mêmes règles à la main.

## Indentation

Des espaces, pas de tabulations : 4 espaces *(Prettier)*.

## Noms

- PascalCase pour les noms de `type` (classes, interfaces, types, enums)
- UPPER_SNAKE_CASE pour les valeurs d'`enum` et les constantes de module
  (`TokenTypeEnum.ACCESS`, `FLOW_EVENTS_STREAM`)
- camelCase pour les noms de `function` et de `method`
- camelCase pour les noms de `property` et les `local variables`
- Des mots entiers dans les noms autant que possible
- Préfixer par `_` un paramètre ou une variable volontairement inutilisé
  *(ESLint)*

## Types

- Ne pas ajouter de `types` ou de `values` à l'espace de noms global
- Ne pas exporter de `types` ou de `functions` sauf s'ils doivent être
  partagés entre plusieurs composants
- Ce que plusieurs services partagent va dans `@tuxify/common` : types,
  schémas Zod, manifestes des fournisseurs, outils NATS
- Les données venues de l'extérieur (corps HTTP, paramètres, webhook) sont
  vérifiées par un schéma Zod de `common/src/schemas` dans la gateway, et par
  class-validator dans l'auth

## Commentaires

- Commentaires au format TSDoc (`/** ... */`) pour les `functions`,
  `interfaces`, `enums` et `classes`
- Dire pourquoi, pas quoi : le code dit déjà quoi
- Chaque fichier source commence par l'identifiant SPDX de sa licence :

```ts
// SPDX-License-Identifier: MIT
// Copyright (c) 2023 Tux Inc.
```

(`LGPL-3.0-or-later` dans `backend/auth`.)

## Chaînes de caractères

- Des "guillemets doubles" pour toutes les chaînes *(Prettier)* ; des
  gabarits (`` `...${valeur}` ``) quand une valeur est insérée
- Toutes les chaînes visibles par l'utilisateur sont externalisées
  (traduites) : dans le frontend, dans `app/locales/en.json` et
  `app/locales/fr.json`, jamais écrites dans un composant

## Style

- Des fonctions fléchées `=>` plutôt que des expressions de fonction
  anonymes
- Toujours entourer de parenthèses les paramètres d'une fonction fléchée
  *(Prettier)* :

```typescript
(x) => x + x
(x, y) => x + y
<T>(x: T, y: T) => x === y
```

- Toujours entourer d'accolades le corps des boucles et des conditions, sauf
  un `if` d'une ligne qui ne fait que `return`, `throw` ou `continue` :

```typescript
if (!isProviderName(value)) throw new NotFoundException("Unknown provider");

for (const step of steps) {
    if (step.type !== "reaction") continue;
    run(step);
}
```

- L'accolade ouvrante est toujours sur la même ligne que ce qui l'exige
  *(Prettier)*
- Pas d'espace à l'intérieur des parenthèses. Une seule espace suit les
  virgules, deux-points et points-virgules dans ces constructions
  *(Prettier)*. Par exemple :

```typescript
for (let i = 0, n = str.length; i < 10; i++) {
    if (x < 10) {
        foo();
    }
}

function f(x: number, y: string): void {}
```

- Virgule finale partout où c'est possible *(Prettier)*

## Modules

- Modules ES partout (`"type": "module"`) : les imports relatifs finissent
  par `.js`, même depuis un fichier `.ts` (`import { X } from "./x.js";`)
- Les imports de types seulement utilisent `import type`
- Les dépendances partagées par plusieurs paquets prennent leur version dans
  le catalogue pnpm (`"zod": "catalog:"` dans `package.json`, version dans
  `pnpm-workspace.yaml`)
