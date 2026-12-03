[Français](../fr/Ecrire-des-tests.md) · **English**

# Writing tests

Tests need no `.env` and no Docker: auth uses an in-memory SQLite database and
generates its own keys
([`backend/auth/test/setup-env.ts`](../../backend/auth/test/setup-env.ts)),
and the services talk to fake NATS clients.

```bash
pnpm build      # the services import the compiled @tuxify/common
pnpm test       # unit tests of common, api-client and every service
pnpm test:e2e   # HTTP tests of the gateway and the auth service
pnpm typecheck  # type check, tests included
pnpm --filter @tuxify/flows test          # one service
pnpm --filter @tuxify/flows test:watch    # watch mode
```

## Tools

| Package | Tool | Files |
| --- | --- | --- |
| `common`, `api-client` | `node:test` (Node 24), compiled by `tsc` | `src/**/*.test.ts` |
| `backend/*` services | Vitest, compiled by SWC | `src/**/*.spec.ts`, `test/*.e2e-spec.ts` |

The shared Vitest configuration is in [`vitest.shared.mts`](../../vitest.shared.mts).
SWC is needed because NestJS dependency injection reads the decorator
metadata, which esbuild (Vite's default compiler) does not emit. Each file
runs in its own process (`pool: "forks"`).

## A service test

The NestJS module is built with `@nestjs/testing`, the NATS client replaced by
a double that returns observables:

```ts
import { Test } from "@nestjs/testing";
import { of, throwError } from "rxjs";

const natsClient = { send: vi.fn(), emit: vi.fn() };

beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [FlowRunner, { provide: "NATS_CLIENT", useValue: natsClient }, ...],
    }).compile();
    runner = moduleRef.get(FlowRunner);
});

it("moves to the next step with the reaction's output", async () => {
    natsClient.send.mockReturnValue(of({ issue_number: 42 }));
    const next = await runner.runStep(run);
    expect(next?.results["r1"]).toEqual({ issue_number: 42 });
});

it("retries the step when the reaction fails", async () => {
    natsClient.send.mockReturnValue(throwError(() => new Error("timeout")));
    await expect(runner.runStep(run)).rejects.toThrow();
});
```

Examples in the repository:

- [`backend/flows/src/runs/tests/flow-runs.spec.ts`](../../backend/flows/src/runs/tests/flow-runs.spec.ts):
  execution, retries, abandon;
- [`backend/gateway/test/security.e2e-spec.ts`](../../backend/gateway/test/security.e2e-spec.ts):
  HTTP requests on the gateway (tokens, validation, webhooks);
- [`backend/auth/test/app.e2e-spec.ts`](../../backend/auth/test/app.e2e-spec.ts):
  full auth journey (sign-up, sign-in, refresh).

## What to test

- **Every security rule**: an undeclared NATS subject refused, an expired
  OAuth state refused, a revoked token refused.
- **The contracts**: a Zod schema accepts the right body and refuses the
  wrong one, with a clear message.
- **The errors**: what happens when NATS, the database or the provider
  answers badly.
- A fix comes with the test that would have caught the bug.

## Checking in the full stack

Unit tests do not replace a run in the real stack, especially for NATS,
JetStream and the databases:

```bash
docker compose up -d
curl -s localhost:3000/health          # every service "up"
docker compose logs -f api_flows
```

For the site, a manual check in the browser (light and dark themes, mobile)
is still needed after a visible change; there are no automated frontend tests
yet.

## In CI

Every pull request runs, in `.github/workflows/ci.yaml`: formatting, lint,
build, type check, unit tests, API client up to date, HTTP tests, site
generation, Android debug build and the link check of this documentation.
