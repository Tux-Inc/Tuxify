[Français](../fr/API-et-contrats.md) · **English**

# API and contracts

The public API has two doors, behind the same domain:

| Prefix | Service | Content |
| --- | --- | --- |
| `/api/auth/*`, `/api/users/*` | auth (Fastify) | sign-up, sign-in, sessions, OAuth, account |
| `/api/*` | gateway (`/api` prefix removed by Traefik) | flows, providers, health, OpenAPI contract |

In development: the gateway on http://localhost:3000, auth on
http://localhost:3010.

## Gateway

| Method and path | Token | Role |
| --- | --- | --- |
| `GET /flows` | yes | flows of the user |
| `POST /flows` | yes | create a flow |
| `GET /flows/{id}` · `PUT /flows/{id}` · `DELETE /flows/{id}` | yes | read, replace, delete |
| `POST /flows/actions/{actionName}` | yes | trigger by hand (202, see [Flows engine](Flows-engine.md)) |
| `GET /providers/infos` | no | catalog of the actions and reactions |
| `GET /providers` | yes | catalog, with the user's linked accounts |
| `GET /providers/{provider}/add` | yes | authorization URL to link an account |
| `GET /providers/{provider}/callback` | no (signed state) | return from the provider, then redirect to the site |
| `DELETE /providers/{provider}` | yes | unlink the account |
| `POST /providers/{provider}/action/{scope}` | webhook secret | provider notifications (Gmail Pub/Sub, Microsoft Graph) |
| `GET /health` | no | health of every service (503 if one is down) |
| `GET /openapi.json` | no | OpenAPI 3.1 contract |
| `GET /about.json` | no | summary of the catalog (format of the Epitech subject) |

The token is an access token from auth, sent as `Authorization: Bearer <token>`.
Limit: 120 requests per minute per IP (600 for webhooks).

## Contracts: Zod, OpenAPI and typed client

```mermaid
flowchart LR
    zod["Zod schemas<br/>common/src/schemas/api.ts"]
    pipe["ZodValidationPipe<br/>(gateway)"]
    oas["openapi.json<br/>api-client/openapi.json"]
    types["TypeScript types<br/>api-client/src/schema.d.ts"]
    client["createTuxifyClient()<br/>@tuxify/api-client"]
    zod --> pipe
    zod -- "z.toJSONSchema<br/>pnpm api:generate" --> oas
    oas -- openapi-typescript --> types
    types --> client
```

- The Zod schemas of [`common/src/schemas`](../../common/src/schemas)
  validate every request of the gateway (`ZodValidationPipe`): an invalid
  body gets a 400 with one message per problem.
- The same schemas produce the OpenAPI document (`z.toJSONSchema`), served on
  `GET /api/openapi.json`, then the types of the
  [`@tuxify/api-client`](../../api-client/README.md) client.
- After changing a schema or a route: `pnpm api:generate`. The CI fails if
  the generated files are not up to date.
- Auth keeps class-validator and its Swagger documentation; the client does
  not cover it.

```ts
import { createTuxifyClient, type FlowBody } from "@tuxify/api-client";

const api = createTuxifyClient({
    baseUrl: "https://tuxify.tux-inc.com/api",
    accessToken: () => auth.accessToken,
});

const body: FlowBody = { name: "My flow", enabled: false, data: [] };
const { data, error } = await api.POST("/flows", { body });
if (error) console.log(error.message); // 400: one message per problem
```

The frontend does not use this client yet: its hand-written types
(`frontend/app/types/I*.ts`) are meant to be replaced by the client's.

## Auth

| Method and path | Role |
| --- | --- |
| `POST /api/auth/sign-up` · `POST /api/auth/confirm-email` | sign-up, email confirmation |
| `POST /api/auth/sign-in` | sign-in: access token in the response, refresh token in a cookie |
| `POST /api/auth/refresh-access` | new access token from the cookie |
| `POST /api/auth/logout` | sign-out (tokens revoked) |
| `POST /api/auth/forgot-password` · `POST /api/auth/reset-password` · `PATCH /api/auth/update-password` | password |
| `GET /api/auth/me` · `GET /api/auth/providers` | current user, linked sign-in methods |
| `GET /api/auth/ext/{google,microsoft,github,facebook,apple}` | OAuth sign-in (`?client=app` from the mobile app) |
| `POST /api/auth/ext/exchange` | exchange of the mobile app's one-time code |
| `GET /api/users/{idOrUsername}` · `PATCH /api/users` · `PATCH /api/users/email` · `DELETE /api/users` | account |
| `GET /api/auth/health` | health |

Sessions are described in [Security and sessions](Security-and-sessions.md).

## Between the services (NATS)

Services never call each other over HTTP: they go through NATS. Main
subjects:

| Subject | Kind | Sender → receiver |
| --- | --- | --- |
| `auth.jwt.verify` | request | gateway → auth |
| `flows.get`, `flow.create`, `flow.get`, `flow.update`, `flow.delete` | request | gateway → flows |
| `infos.providers`, `providers` | request | gateway → providers |
| `providers.<p>.add`, `providers.<p>.add.callback`, `providers.<p>.remove` | request | gateway → providers |
| `provider.<p>.add`, `provider.<p>.add.callback`, `provider.<p>.refresh` | request | providers → provider service |
| `providers.<p>.getTokens`, `providers.<p>.getAllTokens` | request | provider service → providers |
| `provider.<p>.reaction.…` | request | flows → provider service |
| `provider.<p>.action.<scope>` | event | gateway (webhook) → provider service |
| `user.created`, `user.reset_password`, `email.send` | event | auth → mailer |
| `user.deleted` | event | auth → providers, flows (data deletion) |
| `health.<service>` | request | gateway → each service |
| `events.flows.trigger`, `runs.flows.*` | JetStream | see [Flows engine](Flows-engine.md) |
