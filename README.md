## Introduction

Tuxify automates actions between online services, in the spirit of IFTTT:
a flow starts from an action (a new email in Gmail, a new task in Microsoft
To Do...) and runs reactions (send an email, add a calendar event, create a
GitHub issue...) with the data of the previous steps.

- `frontend/`: web and mobile application (Nuxt 4, Nuxt UI 4, Capacitor 9)
- `backend/`: NestJS microservices that talk over NATS: `gateway` (public
  API), `auth`, `flows`, `providers`, `mailer` and one service per
  external provider (`external-providers/google`, `github`, `microsoft`)
- `common/`: types, schemas (Zod) and helpers shared by the services
- `api-client/`: typed client of the gateway API, generated from its OpenAPI
  document (`pnpm api:generate`)
- data: Postgres (auth, providers), MongoDB (flows), NATS JetStream KV (auth: revoked tokens, rate limit)

It started in 2023 as an Epitech project, built in about two months.

## Requirements

- Node.js 24 (see `.nvmrc`)
- pnpm 12 (the exact version is pinned in `package.json` under `packageManager`)
- Docker with Docker Compose

## Installation

The repository is a pnpm workspace: the frontend, every backend service and
the shared `common` package are installed together, with a single lockfile.

```bash
pnpm install
```

Useful commands from the repository root:

| Command | Description |
| --- | --- |
| `pnpm build` | Build every backend service |
| `pnpm build:frontend` | Generate the static frontend |
| `pnpm test` | Run the backend unit tests |
| `pnpm api:generate` | Regenerate the OpenAPI document and the typed API client |
| `pnpm lint` | Lint the backend and `common` (one ESLint config at the root) |
| `pnpm format` | Format the backend and `common` with Prettier |
| `pnpm --filter @tuxify/auth start:dev` | Run one service in watch mode |

## Tests

No `.env` and no Docker needed: the auth tests use an in-memory SQLite
database and generate their own keys (`backend/auth/test/setup-env.ts`), and
the services talk to fake NATS clients.

```bash
pnpm build      # the services import @tuxify/common
pnpm test       # unit tests of common and every backend service (Vitest)
pnpm test:e2e   # HTTP tests of the gateway and the auth service
pnpm typecheck  # type check of the services, tests included
```

## Usage

To use the project in dev mode, you must first start the docker containers. To do this, you must run the following command in the root folder of the project:

```bash
cp .env.example .env
```

Modify the `.env` file to set your environment variables as needed.

Generate the RS256 key pair used by the auth service to sign access tokens (it is never committed):

```bash
./backend/auth/scripts/generate-keys.sh
```

Then, you can start the docker containers by running:

```bash
docker compose up -d
```

Each service waits for its databases to be ready (healthchecks). The database
schemas are created and updated by migrations when auth and providers start
(`backend/auth/src/migrations`, `backend/providers/src/migrations`).

To start only part of the stack, name the services you need: their
dependencies start with them, for example:

```bash
docker compose up -d api_gateway api_auth api_flows   # API without the providers
docker compose up -d frontend                          # frontend + gateway + NATS
```

All Node services share one development image (`Dockerfile.dev`) that contains
the installed workspace; only the sources are mounted, so changes are picked up
in watch mode. Rebuild the image after changing a `package.json` or the
lockfile:

```bash
docker compose build
```

Finally, you can access the application by going to the following address: http://localhost:8080/

## Logs

Every service logs through the same logger (`ServiceLogger` in `common`):

- `LOG_LEVEL`: `fatal`, `error`, `warn`, `info` (default), `debug` or `verbose`
- `LOG_FORMAT`: `json` (default when `NODE_ENV=production`, one object per
  line) or `text`

The gateway gives each HTTP request an id (or keeps a valid `X-Request-Id`
sent by the client) and returns it in the `X-Request-Id` response header. The
id travels with every NATS message as a header, and each log line written
while handling the request carries it (`requestId` in JSON), in every service.

## Traces and metrics (OpenTelemetry)

Off unless `OTEL_EXPORTER_OTLP_ENDPOINT` is set. The services then send
traces and metrics over OTLP/HTTP: one trace follows a request from the
gateway through NATS (the trace context travels in the message headers, like
the request id) to the flows, the providers and the databases; JSON log lines
carry `traceId` and `spanId`. Business metrics: `tuxify.flow.triggers`,
`tuxify.flow.steps` (by provider and outcome), `tuxify.flow.step.duration`,
`tuxify.flow.runs`.

In development, Grafana with Tempo, Prometheus and Loki in one container:

```bash
echo "OTEL_EXPORTER_OTLP_ENDPOINT=http://tuxify-otel:4318" >> .env
docker compose --profile observability up -d
# http://localhost:3001 (admin / admin), Explore -> Tempo
```

The services load it with `NODE_OPTIONS="--import @tuxify/common/telemetry"`
(set in `docker-compose.yml` and the production image).

## Production images

Images are built from the repository root so that pnpm can use the workspace
lockfile:

```bash
docker build -f backend/Dockerfile --build-arg SERVICE=backend/auth -t tuxify-api-auth .
docker build -f frontend/Dockerfile -t tuxify .
```

## Deployment

Production runs on a k3s cluster behind Cloudflare, at
https://tuxify.tux-inc.com (the API under `/api`). Every pull request is
checked by `.github/workflows/ci.yaml`; every push to `main` builds the images
and deploys them. Setup, secrets, operations and backups:
[docs/en/Deployment.md](docs/en/Deployment.md).

## Documentation

The documentation, in English and French, is in [docs/](docs/Home.md):
architecture, flows engine, API, security, mobile app, how to add a provider,
tests, guidelines, deployment and releases. It is mirrored to the
[wiki](https://github.com/Tux-Inc/Tuxify/wiki) on every change on `main`
(edit it in `docs/`, through a pull request).

## Contributors

- Alexandre Kévin De Freitas Martins
- Gwenaël Hubler
- Roman Lopes
- Stéphane Fievez
- Bouna Diallo

## License

[MIT](LICENSE), except the auth service (`backend/auth`), which started from
Afonso Barracha's LGPL tutorial code and is under the
[LGPL-3.0-or-later](backend/auth/LICENSE). Source files state their licence
in their first lines (SPDX identifier).
