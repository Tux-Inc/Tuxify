**Français** · [English](../en/Mobile-app.md)

# Application mobile

Capacitor 9, identifiant `com.tuxinc.tuxify` par défaut (`APP_ID`). Les
projets natifs sont versionnés : `frontend/android/` (Android 8 minimum,
cible API 37) et `frontend/ios/` (iOS 16, Swift Package Manager). Le détail
des commandes est dans le [README du frontend](../../frontend/README.md).

## Le site embarqué

L'application **embarque le site généré**, construit avec
`NUXT_IS_CAPACITOR=true` : elle s'ouvre directement sur l'application
(`/app`), fonctionne hors ligne (police et icônes embarquées) et appelle l'API
à `API_BASE_URL` / `API_AUTH_BASE_URL`.

```bash
pnpm --filter @tuxify/frontend build:mobile          # site pour l'app + cap sync
pnpm --filter @tuxify/frontend exec cap open android # Android Studio (Java 21)
pnpm --filter @tuxify/frontend exec cap open ios     # Xcode
```

Les appels à l'API passent par la pile HTTP native (`CapacitorHttp`,
`CapacitorCookies`) : pour la web view, l'API est un autre site, et le cookie
de rafraîchissement `SameSite=Strict` ne serait jamais envoyé sinon.

Contre la pile locale (Docker Compose), les builds Android de debug
acceptent le HTTP vers `localhost` et `10.0.2.2` :

```bash
API_BASE_URL=http://localhost:3000 API_AUTH_BASE_URL=http://localhost:3010 \
  pnpm --filter @tuxify/frontend build:mobile
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:3010 tcp:3010
```

## Connexion avec un fournisseur

Les fournisseurs refusent la connexion OAuth dans une web view embarquée.
L'application ouvre donc le **navigateur du système**, selon la RFC 8252, avec
PKCE :

```mermaid
sequenceDiagram
    participant App as Application
    participant B as Navigateur du système
    participant A as Auth
    participant P as Fournisseur (Google, Apple…)
    App->>App: code_verifier aléatoire, challenge S256
    App->>B: /api/auth/ext/<p>?client=app&code_challenge=…
    B->>A: début de la connexion
    A->>P: autorisation
    P-->>A: retour (code du fournisseur)
    A->>A: code à usage unique (KV auth-oauth-exchange, 60 s)
    A-->>B: https://tuxify.tux-inc.com/oauth/app?code=…
    B-->>App: lien d'application (App Links / Universal Links)
    App->>A: POST /api/auth/ext/exchange {code, code_verifier}
    A-->>App: session (cookie de rafraîchissement)
```

- Le code ne sert qu'une fois (suppression vérifiée par révision dans le KV)
  et ne vaut rien sans le `code_verifier`, resté dans l'application.
- Code : `frontend/app/composables/useNativeOAuth.ts`,
  `frontend/app/plugins/app-links.client.ts`,
  [`backend/auth/src/oauth2/app-exchange.ts`](../../backend/auth/src/oauth2/app-exchange.ts).
- Si l'application n'est pas installée, la page web `/oauth/app` explique quoi
  faire.

## Liens d'application

Le lien `https://<domaine>/oauth/app` n'ouvre l'application que si le site
publie les fichiers de vérification, générés à la construction quand les
variables sont définies :

| Fichier | Variables |
| --- | --- |
| `/.well-known/assetlinks.json` (Android) | `APP_ID`, `ANDROID_CERT_SHA256` (empreinte de la clé de signature de Google Play) |
| `/.well-known/apple-app-site-association` (iOS) | `APP_ID`, `APPLE_TEAM_ID` |

```bash
curl -s https://tuxify.tux-inc.com/.well-known/assetlinks.json
adb shell pm get-app-links com.tuxinc.tuxify   # "verified" attendu
```

## Bêta restreinte (Google Play, TestFlight)

`.github/workflows/mobile.yaml`, sur un tag `vX.Y.Z` ou à la main : il construit
les applications signées et les envoie sur la piste interne de Google Play et
sur TestFlight avec fastlane (`frontend/fastlane/Fastfile`). Le numéro de
build est le numéro du run. Les secrets et la première publication sont
décrits dans [Déploiement](Deploiement.md#bêta-mobile-google-play-testflight).

Chaque pull request construit aussi l'APK de debug Android ; la construction
iOS (simulateur) ne tourne que sur `main` ou à la demande.
