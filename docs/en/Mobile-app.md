[Français](../fr/Application-mobile.md) · **English**

# Mobile app

Capacitor 9, app id `com.tuxinc.tuxify` by default (`APP_ID`). The native
projects are versioned: `frontend/android/` (Android 8 minimum, target API
37) and `frontend/ios/` (iOS 16, Swift Package Manager). The commands are
detailed in the [frontend README](../../frontend/README.md).

## The embedded site

The app **embeds the generated site**, built with `NUXT_IS_CAPACITOR=true`:
it opens directly on the app (`/app`), works offline (font and icons are
bundled) and calls the API at `API_BASE_URL` / `API_AUTH_BASE_URL`.

```bash
pnpm --filter @tuxify/frontend build:mobile          # site for the app + cap sync
pnpm --filter @tuxify/frontend exec cap open android # Android Studio (Java 21)
pnpm --filter @tuxify/frontend exec cap open ios     # Xcode
```

API calls go through the native HTTP stack (`CapacitorHttp`,
`CapacitorCookies`): for the web view the API is another site, so the
`SameSite=Strict` refresh cookie would otherwise never be sent.

Against the local stack (Docker Compose), Android debug builds accept plain
HTTP to `localhost` and `10.0.2.2`:

```bash
API_BASE_URL=http://localhost:3000 API_AUTH_BASE_URL=http://localhost:3010 \
  pnpm --filter @tuxify/frontend build:mobile
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:3010 tcp:3010
```

## Sign-in with a provider

Providers refuse OAuth sign-in inside an embedded web view. The app therefore
opens the **system browser**, as RFC 8252 recommends, with PKCE:

```mermaid
sequenceDiagram
    participant App as App
    participant B as System browser
    participant A as Auth
    participant P as Provider (Google, Apple...)
    App->>App: random code_verifier, S256 challenge
    App->>B: /api/auth/ext/<p>?client=app&code_challenge=...
    B->>A: sign-in starts
    A->>P: authorization
    P-->>A: callback (provider code)
    A->>A: one-time code (KV auth-oauth-exchange, 60 s)
    A-->>B: https://tuxify.tux-inc.com/oauth/app?code=...
    B-->>App: app link (App Links / Universal Links)
    App->>A: POST /api/auth/ext/exchange {code, code_verifier}
    A-->>App: session (refresh cookie)
```

- The code works once (revision-checked delete in the KV) and is worthless
  without the `code_verifier`, which never leaves the app.
- Code: `frontend/app/composables/useNativeOAuth.ts`,
  `frontend/app/plugins/app-links.client.ts`,
  [`backend/auth/src/oauth2/app-exchange.ts`](../../backend/auth/src/oauth2/app-exchange.ts).
- When the app is not installed, the `/oauth/app` web page explains what to
  do.

## App links

The `https://<domain>/oauth/app` link only opens the app when the site
publishes the verification files, generated at build time when the variables
are set:

| File | Variables |
| --- | --- |
| `/.well-known/assetlinks.json` (Android) | `APP_ID`, `ANDROID_CERT_SHA256` (fingerprint of the Google Play signing key) |
| `/.well-known/apple-app-site-association` (iOS) | `APP_ID`, `APPLE_TEAM_ID` |

```bash
curl -s https://tuxify.tux-inc.com/.well-known/assetlinks.json
adb shell pm get-app-links com.tuxinc.tuxify   # expect "verified"
```

## Restricted beta (Google Play, TestFlight)

`.github/workflows/mobile.yaml`, on a `vX.Y.Z` tag or by hand: it builds the
signed apps and uploads them to the Google Play internal track and to
TestFlight with fastlane (`frontend/fastlane/Fastfile`). The build number is
the run number. Secrets and the first upload are described in
[Deployment](Deployment.md#mobile-beta-google-play-testflight).

Every pull request also builds the Android debug APK; the iOS build
(simulator) only runs on `main` or on demand.
