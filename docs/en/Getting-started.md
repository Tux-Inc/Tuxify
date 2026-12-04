[Français](../fr/Demarrage.md) · **English**

# Getting started

## Requirements

- Node.js 24 (see `.nvmrc`)
- pnpm 12 (the exact version is pinned in `package.json`, `packageManager`
  field; `corepack enable` installs it)
- Docker with Docker Compose
- For the mobile app: Java 21 and Android Studio, Xcode on macOS (see
  [Mobile app](Mobile-app.md))

## Installation

The repository is a pnpm workspace: the frontend, every backend service and
the shared `common` package are installed together, with a single lockfile.

```bash
git clone https://github.com/Tux-Inc/Tuxify.git && cd Tuxify
pnpm install
```

| Folder | Content |
| --- | --- |
| `frontend/` | website and mobile app (Nuxt 4, Nuxt UI 4, Capacitor 9) |
| `backend/` | NestJS microservices: `gateway`, `auth`, `flows`, `providers`, `mailer`, `external-providers/{google,github,microsoft}` |
| `common/` | `@tuxify/common`: types, Zod schemas, provider manifests, NATS helpers, telemetry |
| `api-client/` | `@tuxify/api-client`: typed client of the gateway API |
| `k8s/` | production Kubernetes manifests |
| `docs/` | this documentation |

## Running the full stack

```bash
cp .env.example .env                       # then adapt it if needed
./backend/auth/scripts/generate-keys.sh    # RS256 key pair of auth, never committed
docker compose up -d
```

Each service waits for its databases to be ready (healthchecks). The database
schemas are created and updated by migrations when auth and providers start.

| Address | Service |
| --- | --- |
| http://localhost:8080 | site (`nuxt dev`) |
| http://localhost:3000 | gateway (`/health`, `/openapi.json`) |
| http://localhost:3010 | auth (`/api/auth/...`) |
| http://localhost:8222 | NATS monitoring |
| `localhost:5432`, `localhost:27017` | Postgres, MongoDB |
| http://localhost:3001 | Grafana, with `--profile observability` (see [Observability](Observability.md)) |

To start only part of the stack, name the services you need: their
dependencies start with them.

```bash
docker compose up -d api_gateway api_auth api_flows   # API without the providers
docker compose up -d frontend                          # frontend + gateway + NATS
```

All Node services share one development image (`Dockerfile.dev`) that
contains the installed workspace; only the sources are mounted, so changes
are picked up in watch mode. Rebuild the image after changing a
`package.json`, the lockfile or `common`:

```bash
docker compose build
```

## Useful commands

From the repository root:

| Command | Role |
| --- | --- |
| `pnpm build` | build every backend service |
| `pnpm build:frontend` | generate the static site |
| `pnpm test` · `pnpm test:e2e` · `pnpm typecheck` | tests (see [Writing tests](Writing-tests.md)) |
| `pnpm lint` · `pnpm format` | lint and formatting (see [Coding guidelines](Coding-guidelines.md)) |
| `pnpm api:generate` | regenerate the OpenAPI document and the typed client |
| `pnpm --filter @tuxify/auth start:dev` | run one service outside Docker, in watch mode |
| `pnpm --filter @tuxify/frontend dev` | run the site outside Docker |

## Configuration

The whole local configuration is in `.env` (commented template:
[`.env.example`](../../.env.example)). The OAuth credentials of the providers
(Google, Microsoft, GitHub, Apple) are optional locally: without them, the
matching sign-in and linking are off.

In production, the same settings come from the GitHub Variables and Secrets
(see [Deployment](Deployment.md)).

## Troubleshooting

| Symptom | Lead |
| --- | --- |
| A port is already taken | another local project uses it: start with `docker compose -p tuxify-test` and an override file that changes `ports` |
| A service keeps restarting after a dependency change | `docker compose build` then `docker compose up -d` |
| `GET localhost:3000/health` answers 503 | the body names the service that is down: `docker compose logs <service>` |
