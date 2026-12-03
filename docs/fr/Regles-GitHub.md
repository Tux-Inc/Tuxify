**Français** · [English](../en/Github-guidelines.md)

# Règles GitHub

## Intro

Voici les règles GitHub de Tuxify.

Nous suivons principalement deux conventions :

- [Workflow Gitflow](https://www.atlassian.com/fr/git/tutorials/comparing-workflows/gitflow-workflow)
- [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/)

La première est un workflow pour gérer nos branches, la seconde une
convention pour nos messages de commit. Les deux sont adaptées au projet :
les adaptations sont signalées par **Dans Tuxify**.

## Workflow

### Gitflow

Gitflow est un workflow qui définit un modèle de branches strict, conçu
autour des releases du projet. Il offre un cadre solide pour gérer des projets
d'une certaine taille.

```mermaid
gitGraph
    commit id: "v1.0.0" tag: "v1.0.0"
    branch develop
    checkout develop
    commit
    branch feat/flows-retries
    checkout feat/flows-retries
    commit
    commit
    checkout develop
    merge feat/flows-retries id: "PR #140"
    branch docs/wiki
    checkout docs/wiki
    commit
    checkout develop
    merge docs/wiki id: "PR"
    checkout main
    merge develop id: "release" tag: "v1.1.0"
```

#### Branches principales

Le dépôt central a deux branches principales, à durée de vie infinie :

- `main`
- `develop`

`origin/main` est la branche dont le HEAD reflète toujours un état prêt pour
la production.

`origin/develop` est la branche dont le HEAD reflète toujours les derniers
changements livrés pour la prochaine release. On l'appelle aussi la « branche
d'intégration ».

Quand le code de `develop` atteint un point stable et prêt à sortir, tous les
changements sont fusionnés dans `main` et marqués d'un numéro de release.

Chaque fusion dans `main` est donc, par définition, une nouvelle release de
production. En 2023, nous écrivions qu'on pourrait en théorie utiliser un hook
Git pour construire et déployer le logiciel à chaque commit sur `main`.

**Dans Tuxify**, c'est devenu réel : chaque push sur `main` construit les
images et les déploie (`.github/workflows/build.yaml`, puis `deploy.yaml`), et
un tag `vX.Y.Z` envoie les applications mobiles sur les pistes de test. Voir
[Processus de release](Processus-de-release.md).

#### Branches de support

À côté des branches principales, notre modèle utilise des branches de support
pour travailler en parallèle, suivre les fonctionnalités et corriger
rapidement la production. Contrairement aux branches principales, elles ont
une durée de vie limitée et finissent supprimées.

Gitflow en définit trois types :

- les branches de fonctionnalité (feature)
- les branches de release
- les branches de correctif (hotfix)

**Dans Tuxify**, chaque changement passe par une branche de fonctionnalité, et
les branches de release sont remplacées par une pull request de `develop` vers
`main`. Un correctif suit Gitflow : il part de `main`, y revient par pull
request, puis est aussi ramené dans `develop`.

#### Branches de fonctionnalité

Partent de :

- `develop`

Reviennent dans :

- `develop`

Nommage :

- **Dans Tuxify** : `<type>/<description-courte>`, où `<type>` est un type
  Conventional Commits (`feat/`, `fix/`, `docs/`, `ci/`, `build/`,
  `refactor/`, `chore/`), par exemple `feat/stores-4b-apple`
- jamais `main` ni `develop`

Les branches de fonctionnalité (ou branches thématiques) servent à développer
une fonctionnalité pour la prochaine release ou une release plus lointaine.
Elles existent tant que la fonctionnalité est en développement, puis sont
fusionnées dans `develop` ou abandonnées (en cas d'expérience décevante).

#### Créer une branche de fonctionnalité

On part d'un `develop` à jour :

```bash
git switch develop && git pull
git switch -c feat/ma-fonctionnalite
```

#### Intégrer une fonctionnalité terminée dans develop

En 2023, les fonctionnalités terminées étaient fusionnées en local avec
`git merge --no-ff mafonctionnalite`. L'option `--no-ff` crée toujours un
commit de fusion, même quand une avance rapide serait possible : on garde la
trace de l'existence de la branche, et tous les commits de la fonctionnalité
restent groupés.

**Dans Tuxify**, la branche est poussée et fusionnée par une **pull request**
vers `develop`, qui crée le même commit de fusion :

```bash
git push -u origin feat/ma-fonctionnalite
gh pr create --base develop
```

- une pull request par changement, toujours vers `develop` (jamais par-dessus
  la branche d'une autre pull request) ;
- la CI doit être verte (`.github/workflows/ci.yaml`) : formatage, lint,
  build, types, tests, site, build Android, liens de la documentation ;
- un membre de l'équipe relit et fusionne ; la branche est supprimée après la
  fusion.

## Conventional Commits

Conventional Commits est une spécification qui donne aux messages de commit un
sens lisible par les humains comme par les machines.

Le message de commit est structuré ainsi :

```bash
<type>[portée facultative]: <description>

[corps facultatif]

[pied(s) facultatif(s)]
```

Ses éléments :

- `fix:` corrige un bug (correspond à PATCH en versionnage sémantique).
- `feat:` ajoute une fonctionnalité (correspond à MINOR).
- `BREAKING CHANGE:` en début de corps ou de pied, ou un `!` après le type,
  signale un changement cassant de l'API (correspond à MAJOR).
- D'autres types sont permis, par exemple ceux de
  [@commitlint/config-conventional](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional) :
  `build`, `chore`, `ci`, `docs`, `perf`, `refactor`, `revert`, `style`,
  `test`.
- Une portée peut préciser le type, entre parenthèses. **Dans Tuxify**, c'est
  la partie du monorepo : `feat(auth): …`, `fix(flows): …`,
  `build(frontend): …`, `ci(mobile): …`.
- D'autres pieds que `BREAKING CHANGE: <description>` sont possibles, sur le
  modèle du [format des trailers git](https://git-scm.com/docs/git-interpret-trailers).

Règles d'écriture (les messages sont en anglais) :

- **Sujet** (obligatoire) : une description concise du changement, à
  l'impératif présent : « change », pas « changed » ni « changes ». Pas de
  majuscule au début, pas de point à la fin.
- **Corps** (facultatif) : à l'impératif présent aussi ; il donne la raison
  du changement et le compare au comportement d'avant.
- **Pied** (facultatif) : les changements cassants, et les issues GitHub que
  ce commit ferme (`Closes #123`).

### Exemples

```bash
feat(flows): retry a failing step from that step only

A step that failed used to restart the whole flow, running the
reactions already done again. Each step is now a JetStream message,
acknowledged on its own.

Closes #123
```

```bash
fix(gateway): reject webhook scopes that the manifest does not declare
```

```bash
feat(api)!: return 202 for manual triggers

BREAKING CHANGE: POST /flows/actions/:actionName no longer waits for the
flows to run; it answers {"queued": true} once the trigger is stored.
```

```bash
revert: feat(flows): make the thing faster

This reverts commit 123abc.
```
