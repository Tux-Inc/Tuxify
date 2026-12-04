[Français](../fr/Regles-GitHub.md) · **English**

# GitHub guidelines

## Intro

These are Tuxify GitHub guidelines.

We principally follow two guidelines:

- [Gitflow workflow](https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow)
- [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)

The first one is a workflow that we use to manage our branches and the second
one is a convention for our commit messages. Both are adapted to the project:
the adaptations are marked **In Tuxify**.

## Workflow

### Gitflow

Gitflow is a workflow that defines a strict branching model designed around
the project release. This provides a robust framework for managing larger
projects.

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

#### Main branches

The central repo holds two main branches with an infinite lifetime:

- `main`
- `develop`

We consider `origin/main` to be the main branch where the source code of HEAD
always reflects a production-ready state.

We consider `origin/develop` to be the main branch where the source code of
HEAD always reflects a state with the latest delivered development changes
for the next release. Some would call this the "integration branch".

When the source code in the `develop` branch reaches a stable point and is
ready to be released, all of the changes are merged back into `main` and
tagged with a release number.

Therefore, each time changes are merged back into `main`, this is a new
production release by definition. In 2023 we wrote that we could
theoretically use a Git hook to build and roll out the software every time
there was a commit on `main`.

**In Tuxify**, this is now real: every push to `main` builds the images and
deploys them (`.github/workflows/build.yaml`, then `deploy.yaml`), and a `vX.Y.Z`
tag uploads the mobile apps to the test tracks. See
[Release process](Release-process.md).

#### Supporting branches

Next to the main branches, our development model uses supporting branches to
aid parallel development between team members, ease tracking of features and
fix production problems quickly. Unlike the main branches, these branches
always have a limited lifetime, since they are removed eventually.

Gitflow defines three types:

- Feature branches
- Release branches
- Hotfix branches

**In Tuxify**, we use feature branches for every change, and release branches
are replaced by a pull request from `develop` into `main`. A hotfix follows
Gitflow: it starts from `main`, goes back into `main` by pull request, and is
then brought into `develop` too.

#### Feature branches

May branch off from:

- `develop`

Must merge back into:

- `develop`

Branch naming convention:

- **In Tuxify**: `<type>/<short-description>`, where `<type>` is a
  Conventional Commits type (`feat/`, `fix/`, `docs/`, `ci/`, `build/`,
  `refactor/`, `chore/`), for example `feat/stores-4b-apple`
- never `main` or `develop`

Feature branches (sometimes called topic branches) are used to develop new
features for the upcoming or a distant future release. A feature branch
exists as long as the feature is in development, and is eventually merged
back into `develop` or discarded (in case of a disappointing experiment).

#### Creating a feature branch

When starting work on a new feature, branch off from an up-to-date `develop`
branch:

```bash
git switch develop && git pull
git switch -c feat/my-feature
```

#### Incorporating a finished feature on develop

In 2023, finished features were merged locally with
`git merge --no-ff myfeature`. The `--no-ff` flag causes the merge to always
create a new commit object, even if the merge could be performed with a
fast-forward. This avoids losing information about the historical existence
of a feature branch and groups together all commits that together added the
feature.

**In Tuxify**, the branch is pushed and merged through a **pull request**
into `develop`, which creates the same merge commit:

```bash
git push -u origin feat/my-feature
gh pr create --base develop
```

- one pull request per change, always against `develop` (never on top of
  another pull request's branch);
- the CI must be green (`.github/workflows/ci.yaml`): formatting, lint,
  build, type check, tests, site, Android build, documentation links;
- a team member reviews and merges; the branch is deleted after the merge.

## Conventional Commits

Conventional Commits is a specification for adding human and machine
readable meaning to commit messages.

The commit message should be structured as follows:

```bash
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

The commit contains the following structural elements:

- `fix:` a commit of the type fix patches a bug in your codebase (this
  correlates with PATCH in semantic versioning).
- `feat:` a commit of the type feat introduces a new feature to the codebase
  (this correlates with MINOR in semantic versioning).
- `BREAKING CHANGE:` a commit that has this text at the beginning of its
  optional body or footer section, or a `!` after the type, introduces a
  breaking API change (correlating with MAJOR in semantic versioning).
- Types other than `fix:` and `feat:` are allowed, for example those of
  [@commitlint/config-conventional](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional):
  `build`, `chore`, `ci`, `docs`, `perf`, `refactor`, `revert`, `style`,
  `test`.
- A scope may be provided to a commit's type, to provide additional
  contextual information, in parentheses. **In Tuxify**, the scope is the
  part of the monorepo: `feat(auth): …`, `fix(flows): …`, `build(frontend): …`,
  `ci(mobile): …`.
- Footers other than `BREAKING CHANGE: <description>` may be provided and
  follow a convention similar to the
  [git trailer format](https://git-scm.com/docs/git-interpret-trailers).

Writing rules:

- **Subject line** (required): a succinct description of the change. Use the
  imperative, present tense: "change" not "changed" nor "changes". Don't
  capitalize the first letter. No dot (.) at the end.
- **Body** (optional): just as in the subject line, use the imperative,
  present tense. The body should include the motivation for the change and
  contrast it with the previous behavior.
- **Footer** (optional): information about breaking changes, and the
  GitHub issues that this commit closes (`Closes #123`).

### Examples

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
