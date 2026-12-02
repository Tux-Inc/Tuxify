# Flows

Stores the users' flows and runs them: when an action fires (`flows.actions`), it calls the reactions of the matching flows in order, with the outputs of the previous steps.

Storage: MongoDB (Mongoose).

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/flows start:dev   # watch mode
pnpm --filter @tuxify/flows test        # unit tests
```
