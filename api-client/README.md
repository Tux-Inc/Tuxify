# @tuxify/api-client

Typed client of the Tuxify gateway API (flows and providers).

- `openapi.json`: OpenAPI 3.1 document of the gateway, generated from the Zod
  schemas of `@tuxify/common` that validate its requests (also served on
  `GET /api/openapi.json`).
- `src/schema.d.ts`: TypeScript types generated from it by
  [openapi-typescript](https://openapi-ts.dev).
- `src/index.ts`: `createTuxifyClient()`, built on
  [openapi-fetch](https://openapi-ts.dev/openapi-fetch/): paths, parameters,
  bodies and responses are checked by TypeScript.

Both files are generated: never edit them by hand. After changing a schema in
`common/src/schemas` or a route of the gateway:

```bash
pnpm api:generate   # from the repository root
```

The CI fails if they are not up to date.

## Usage

```ts
import { createTuxifyClient, type FlowBody } from "@tuxify/api-client";

const api = createTuxifyClient({
    baseUrl: "https://tuxify.tux-inc.com/api",
    accessToken: () => auth.accessToken, // sent as a bearer token
});

const { data: flows } = await api.GET("/flows");

const body: FlowBody = { name: "My flow", enabled: false, data: [] };
const { data, error } = await api.POST("/flows", { body });
if (error) console.log(error.message); // 400: one message per problem
```

The frontend does not use it yet: its hand-written types
(`frontend/app/types/I*.ts`) are meant to be replaced by the ones exported here
(`Flow`, `FlowBody`, `FlowStep`, `ProviderCatalogEntry`...).

Sign-in and accounts belong to the auth service (`/api/auth`), not covered by
this client.
