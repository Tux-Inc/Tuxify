# Auth

Accounts, email confirmation, password reset, sign-in with a password or with Google, Microsoft and GitHub, and the sessions (access token, refresh token in an httpOnly cookie). It also answers the other services over NATS (`auth.jwt.verify` and the health check).

Storage: Postgres (MikroORM, migrations in `src/migrations`), NATS KV, i.e. JetStream key-value buckets `auth-revoked-tokens` and `auth-rate-limit` (revoked refresh tokens, rate limit counters, shared by the replicas; in memory in the unit tests).

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/auth start:dev   # watch mode
pnpm --filter @tuxify/auth test        # unit tests
pnpm --filter @tuxify/auth test:e2e    # HTTP tests
```

## Origin and licence

This service started from the code of Afonso Barracha's tutorial series
[NestJS Authentication with OAuth2.0](https://dev.to/tugascript/nestjs-authentication-with-oauth20-adding-external-providers-2kj),
published under the GNU LGPL v3. It is distributed under the same licence
(LGPL-3.0-or-later, see [LICENSE](LICENSE)); the rest of the repository is
under the MIT licence.
