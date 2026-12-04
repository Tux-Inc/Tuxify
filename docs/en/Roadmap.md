[Français](../fr/Feuille-de-route.md) · **English**

# Roadmap

The roadmap of the project handed in in 2023 is kept in
[Roadmap 2023](Roadmap-2023.md).

## Done: modernisation (late 2026)

- **Security**: no tokens in URLs, `httpOnly` refresh cookie, signed OAuth
  state, encrypted provider tokens, NATS subjects limited to what the
  manifests declare, authenticated webhooks, NATS with a token.
- **Foundations**: pnpm monorepo, Node 24, TypeScript 6, NestJS 12 as ES
  modules, MikroORM 7, Vitest, shared ESLint and Prettier, CI on every pull
  request.
- **Platform**: durable flow execution (NATS JetStream), NATS KV instead of
  Redis, declarative provider catalog, Zod contracts, OpenAPI and typed
  client, correlated JSON logs, OpenTelemetry.
- **Frontend**: Nuxt 4, Nuxt UI 4, Tailwind CSS 4, pre-rendered site,
  Capacitor 9 app (Android, iOS) that works offline.
- **Production**: Kubernetes (k3s) behind Cloudflare, continuous deployment
  from `main`, backups, new domains `tuxify.tux-inc.com` and
  `tuxify.tux-inc.fr`.
- **Stores**: sign-in through the system browser (PKCE), Sign in with Apple,
  app links, beta pipeline to Google Play and TestFlight.
- **Documentation**: this wiki, bilingual, kept in the repository.

## In progress

- First release of the modernised version (`develop` → `main`) and first
  deployment.
- Restricted beta on Google Play and TestFlight, then publication.

## Ideas

| Idea | Where |
| --- | --- |
| Wire the GitHub "Issue created" trigger (declared in the manifest, not implemented) | github service |
| Use the typed API client in the frontend instead of the hand-written types | frontend, `@tuxify/api-client` |
| Frontend lint, formatting and automated tests | frontend |
| Refresh token rotation | auth |
| Choose the production telemetry backend | operations |
| New providers (see [How to add a new provider](How-to-add-a-new-provider.md)) | backend |

An idea becomes a GitHub issue when someone takes it on.
