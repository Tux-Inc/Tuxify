# Tuxify frontend

Web and mobile application of Tuxify: the public site (home, pricing,
integrations, contact) and the app where users connect their services and
build their flows.

![Home page](docs/screenshots/home-dark.png)

## Stack

- [Nuxt 4](https://nuxt.com) with Vue 3 and TypeScript, pre-rendered as a
  static site (`nuxt generate`)
- [Nuxt UI 4](https://ui.nuxt.com) and Tailwind CSS 4, light and dark
  themes (colors and icons in `app/app.config.ts`, theme in
  `app/assets/css/main.css`)
- vue-i18n: English and French (`app/locales/`)
- [Capacitor](https://capacitorjs.com) for the Android and iOS application

## Screenshots

| Light theme | Mobile |
| --- | --- |
| ![Home page, light theme](docs/screenshots/home-light.png) | <img src="docs/screenshots/mobile-home.png" alt="Home page on a phone" width="260"> |

**Sign in**, then the app home with the user's flows:

![Sign in](docs/screenshots/sign-in.png)

![App home](docs/screenshots/app-home.png)

**Flows**: each flow starts with an action and runs its reactions in order. A
reaction input can reuse an output of a previous step (`{{flow.step.<uuid>.<output>}}`).

![Flow list](docs/screenshots/flows.png)

![Flow editor](docs/screenshots/flow-editor.png)

**Services**: the actions and reactions of each provider, and the link to the
user's account.

![Services](docs/screenshots/services.png)

## Development

The frontend talks to the gateway (`API_BASE_URL`) and to the auth service
(`API_AUTH_BASE_URL`). Start the backend first (see the main
[README](../README.md)), then, from the repository root:

```bash
pnpm install
pnpm --filter @tuxify/frontend dev        # http://localhost:8080
```

With the Docker Compose stack, `docker compose up -d frontend` starts it with
the gateway.

The design system page, `/components`, lists the UI components. It is only
served by `nuxt dev`: production builds leave it out (`$production` in
`nuxt.config.ts`).

### Configuration

Read when the site is built (`runtimeConfig.public` in `nuxt.config.ts`):

| Variable | Default | Description |
| --- | --- | --- |
| `API_BASE_URL` | `https://tuxify.tux-inc.com/api` | Gateway URL (Traefik removes the `/api` prefix) |
| `API_AUTH_BASE_URL` | `https://tuxify.tux-inc.com` | Auth service URL (its routes start with `/api/auth`) |
| `NUXT_IS_CAPACITOR` | `false` | `true` in the mobile build: `/` opens the app directly |

The site's origin must be in `CORS_ORIGINS` of the gateway and of the auth
service.

## Sessions

The access token only lives in memory (`app/composables/useAuth.ts`). The refresh
token is an httpOnly cookie set by the auth service, so a reload restores the
session through `/api/auth/refresh-access`
(`app/middleware/auth.global.ts`), which also protects `/app` and sends signed-in
users away from `/auth`. API calls go through `useApiRequest`, which adds the
access token; when the gateway refuses it (401/403), the token is refreshed
once and the call retried, otherwise the user goes back to the sign-in page.

## Project structure

The application code is in `app/` (Nuxt 4 layout); configuration, static
files and the native projects stay at the root.

| Folder | Content |
| --- | --- |
| `app/pages/` | Routes: public pages, `auth/` (sign in, sign up, password reset, email confirmation), `app/` (home, flows, services, settings), `oauth/` (return from the OAuth providers) |
| `app/components/` | Site components; `App/` for the app (navigation, flow blocks and editor) |
| `app/layouts/` | `default`, `navigation` (public site), `app-navigation` (app, with the command palette, ⌘ K) |
| `app/composables/` | `useAuth` (session), `useApiRequest` (gateway calls) |
| `app/middleware/` | Session and route protection, mobile entry point |
| `app/plugins/` | i18n, event bus |
| `app/locales/` | English and French translations |
| `app/types/` | TypeScript interfaces of the flows, blocks and components |
| `app/assets/css/` | Global styles (Tailwind) |
| `public/` | Static files (landing page images, favicon) |
| `assets/` | Sources of the mobile icons and splash screens (`pnpm mobile:assets`) |

## Production

```bash
pnpm --filter @tuxify/frontend generate   # static site in .output/public
```

The image is built from the repository root and serves the site with nginx;
pages that are not pre-rendered (`/app/flows/<id>`) use the SPA fallback
`200.html`:

```bash
docker build -f frontend/Dockerfile -t tuxify \
  --build-arg API_BASE_URL=https://tuxify.tux-inc.com/api \
  --build-arg API_AUTH_BASE_URL=https://tuxify.tux-inc.com .
```

## Mobile

Capacitor 9, app id `com.tuxinc.tuxify`. The native projects are versioned:
`android/` (minimum Android 8, target API 37) and `ios/` (iOS 16,
Swift Package Manager). Icons and splash screens are generated from
`assets/` (`pnpm mobile:assets`).

```bash
pnpm --filter @tuxify/frontend build:mobile   # site for the app + cap sync
pnpm --filter @tuxify/frontend exec cap open android   # Android Studio (Java 21)
pnpm --filter @tuxify/frontend exec cap open ios       # Xcode
```

The app **embeds the generated site** (built with `NUXT_IS_CAPACITOR=true`):
it opens on the app, works offline (font and icons are bundled, nothing is
loaded from a CDN) and calls the API at `API_BASE_URL` / `API_AUTH_BASE_URL`.
API requests go through Capacitor's native HTTP stack (`CapacitorHttp`,
`CapacitorCookies`): for the web view the API is another site, so the
`SameSite=Strict` refresh cookie would otherwise never be sent.
`CAPACITOR_SERVER_URL` (at `cap sync`) makes the app show a remote site
instead, e.g. `nuxt dev` for live reload.

Against the local stack (Docker Compose), Android debug builds may use plain
HTTP to `localhost` and `10.0.2.2` (`android/app/src/debug`, never in
release builds):

```bash
API_BASE_URL=http://localhost:3000 API_AUTH_BASE_URL=http://localhost:3010 \
  pnpm --filter @tuxify/frontend build:mobile
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:3010 tcp:3010
```

### Sign-in in the app (Google, GitHub, Apple)

The provider pages open in the **system browser** (Custom Tabs,
SFSafariViewController: Google refuses embedded web views), which does not
share its cookies with the app. `useNativeOAuth` sends `client=app` and a PKCE
challenge; at the end, the auth service redirects to
`https://<site>/oauth/app?code=…`, an **App Link / Universal Link** that opens
the app (`plugins/app-links.client.ts`), which exchanges the code with its
verifier for the session. On the web nothing changes; `/oauth/app` only shows
a "continue in the app" page when the link opens in a browser.

The link only opens the app once the site proves it belongs to it:

| Build variable (site image) | File generated | Value |
| --- | --- | --- |
| `APP_ID` | both | application id / bundle id (default `com.tuxinc.tuxify`) |
| `ANDROID_CERT_SHA256` | `/.well-known/assetlinks.json` | SHA-256 fingerprints of the signing certificates (comma separated) |
| `APPLE_TEAM_ID` | `/.well-known/apple-app-site-association` | Team ID of the Apple developer account |

Each file is generated only when its value is set. The apps declare the host:
`appLinkHost` / `APP_LINK_HOST` (Android, default `tuxify.tux-inc.com`;
`-PappId=` also sets the application id) and the `APP_LINK_HOST` build
setting of the iOS target (Associated Domains entitlement, `App.entitlements`,
which needs a paid Apple developer account to sign).

Release builds take their version from the pipeline:
`./gradlew bundleRelease -PversionCode=42 -PversionName=1.2.0` (signed with the
upload key when `ANDROID_UPLOAD_KEYSTORE_PATH` and its passwords are set),
`xcodebuild ... MARKETING_VERSION=1.2.0 CURRENT_PROJECT_VERSION=42`. Every
pull request builds both apps (CI jobs *Android* and *iOS*).

The restricted beta goes through `.github/workflows/mobile.yaml`: on a `vX.Y.Z`
tag or by hand, it builds the signed apps and uploads them to the Google Play
internal track and to TestFlight with fastlane (`fastlane/Fastfile`). Secrets
and variables: `docs/en/Deployment.md`, "Mobile beta".

## License

[MIT](../LICENSE)
