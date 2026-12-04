# Microsoft

Microsoft account linking, the Outlook and Microsoft To Do actions (Microsoft Graph subscriptions, renewed every 12 hours) and the Outlook, To Do and OneNote reactions.

Storage: none (tokens are kept by providers).

## Development

From the repository root (see the main [README](../../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/microsoft start:dev   # watch mode
pnpm --filter @tuxify/microsoft test        # unit tests
```
