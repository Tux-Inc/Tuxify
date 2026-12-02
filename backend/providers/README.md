# Providers

Keeps the links between users and external services, with their OAuth tokens encrypted at rest, and the catalog of the available actions and reactions.

Storage: Postgres (TypeORM, migrations in `src/migrations`).

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/providers start:dev   # watch mode
pnpm --filter @tuxify/providers test        # unit tests
```
