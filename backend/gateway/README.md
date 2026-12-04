# Gateway

Public HTTP API used by the frontend. It checks the access token and forwards each request to the right service over NATS. `GET /health` reports the state of every service.

Requests are validated with the Zod schemas of `@tuxify/common` (`ZodValidationPipe`); the same schemas generate the OpenAPI document, served on `GET /openapi.json` and written to [`api-client/openapi.json`](../../api-client) by `pnpm api:generate`.

Storage: none (NATS only).

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/gateway start:dev   # watch mode
pnpm --filter @tuxify/gateway test        # unit tests
pnpm --filter @tuxify/gateway test:e2e    # HTTP tests
```
