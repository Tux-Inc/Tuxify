# Providers

Keeps the links between users and external services, with their OAuth tokens encrypted at rest, and the catalog of the available actions and reactions.

Storage: Postgres (TypeORM, migrations in `src/migrations`).

## Catalog of the providers

Each provider is declared once, by a manifest in `@tuxify/common` (`common/src/providers/<name>.ts`, `defineProvider`): title, image, actions, reactions, webhook scopes. From the manifests:

- the provider service writes its manifest to the NATS KV bucket `providers-catalog` when it starts; this service watches the bucket and serves the catalog (`infos.providers`, `providers`);
- the gateway and flows only accept the declared steps as NATS subjects (`isProviderStepName`), and the gateway only the declared webhook scopes.

Adding an action or a reaction: declare it in the manifest, then handle its subject in the provider service.

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/providers start:dev   # watch mode
pnpm --filter @tuxify/providers test        # unit tests
```
