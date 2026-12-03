# Auth

Accounts, email confirmation, password reset, sign-in with a password or with Google, Microsoft and GitHub, and the sessions (access token, refresh token in an httpOnly cookie). It also answers the other services over NATS (`auth.jwt.verify` and the health check).

Storage: Postgres (MikroORM, migrations in `src/migrations`), NATS KV, i.e. JetStream key-value buckets `auth-revoked-tokens`, `auth-rate-limit` and `auth-oauth-exchange` (revoked refresh tokens, rate limit counters, one-time codes of the mobile app logins; shared by the replicas, in memory in the unit tests).

## OAuth sign-in from the mobile app

The provider pages open in the system browser (RFC 8252), which does not share
its cookies with the app, so the app gets a one-time code instead of the
refresh cookie, protected by PKCE (RFC 7636):

1. The app opens `/api/auth/ext/<provider>?client=app&code_challenge=<S256>`
   in the system browser; it keeps the `code_verifier`.
2. After the provider, the callback redirects to `OAUTH_APP_REDIRECT`
   (default `<domain>/oauth/app`, an App Link / Universal Link) with
   `?code=`, valid 60 seconds, once.
3. The app sends `POST /api/auth/ext/exchange` `{ code, code_verifier }`: it
   gets the refresh cookie (204), then calls `/api/auth/refresh-access` like
   the web `/oauth` page. A code intercepted by another app is useless
   without the verifier.

Without `client=app`, the web login is unchanged.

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
