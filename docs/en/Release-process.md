[Français](../fr/Processus-de-release.md) · **English**

# Release process

We deploy continuously from the `main` branch: every merge into `main` is a
release (see [GitHub guidelines](Github-guidelines.md)).

```mermaid
flowchart LR
    pr["PR develop → main"] --> main(["main"])
    main --> build["build.yaml<br/>CI checks<br/>9 images to GHCR"]
    build --> deploy["deploy.yaml<br/>config, secrets, apply -k,<br/>rollouts, smoke tests"]
    deploy --> prod(["tuxify.tux-inc.com"])
    main --> tag["tag vX.Y.Z"]
    tag --> mobile["mobile.yaml<br/>signed AAB + IPA"]
    mobile --> stores(["Google Play (internal track)<br/>TestFlight"])
```

## Steps

1. **Prepare**: `develop` holds everything that goes out; its CI is green.
2. **Open the pull request** `develop` → `main`, with the list of changes
   since the last release (titles of the merged pull requests) and any
   manual action (new secret, new variable, migration).
3. **Merge**: `build.yaml` runs the CI checks again, then builds the 9 images
   and pushes them to GHCR with two tags, `latest` and the commit SHA.
4. **Automatic deployment**: `deploy.yaml` starts when the build succeeded.
   It creates the ConfigMap and the Secrets from the GitHub Variables and
   Secrets (environment `production`), applies `k8s/production` with the
   images of that SHA, waits for each rollout, then checks
   `https://tuxify.tux-inc.com/api/health` and the home page. One deployment
   at a time.
5. **Tag the version** on `main`:

   ```bash
   git switch main && git pull
   git tag -a v1.1.0 -m "v1.1.0" && git push origin v1.1.0
   ```

   The tag starts `mobile.yaml`: the signed apps go to the Google Play
   internal track and to TestFlight, with version `1.1.0` and the run number
   as build number.

6. **Check**: `kubectl -n tuxify-prod get pods`, the home page, a sign-in, a
   flow.

## Version numbers

Semantic versioning, `vMAJOR.MINOR.PATCH`, derived from the commits (see
[GitHub guidelines](Github-guidelines.md#conventional-commits)):

| Since the last version | New version |
| --- | --- |
| at least one breaking change (`!`, `BREAKING CHANGE`) | MAJOR |
| at least one `feat` | MINOR |
| only `fix`, `docs`, `ci`... | PATCH |

`v0.9.0` is the version handed in to Epitech in 2023, `v1.0.0` the state of
`main` before the 2026 modernisation.

## Images

All on `ghcr.io/tux-inc/`:

| Image | Content |
| --- | --- |
| `tuxify` | the site (nginx, generated files) |
| `tuxify-api-gateway` | gateway |
| `tuxify-api-auth` | auth |
| `tuxify-api-providers` | providers |
| `tuxify-api-flows` | flows |
| `tuxify-api-mailer` | mailer |
| `tuxify-api-google`, `tuxify-api-github`, `tuxify-api-microsoft` | providers |

## Rolling back

- `kubectl -n tuxify-prod rollout undo deploy/tuxify-<service>`, service by
  service;
- or re-run the deploy workflow of an earlier commit (Actions → Deploy to
  Kubernetes → Re-run), which applies the images of that commit;
- on the stores side, a test build is withdrawn from the Play Console or App
  Store Connect.

Database migrations are not undone automatically: a release that contains
some needs preparing (fresh backup, see [Deployment](Deployment.md#backups)).

> In 2023, the application was deployed to Heroku on every push to `master`,
> and each GitHub release carried the debug APK and the signed AAB. GitHub
> releases no longer carry files: the apps go through the stores.
