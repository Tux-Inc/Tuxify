**Français** · [English](../en/Security-and-sessions.md)

# Sécurité et sessions

## Sessions

| Jeton | Durée | Où il vit | Signature |
| --- | --- | --- | --- |
| Accès | 10 min (`JWT_ACCESS_TIME`) | en mémoire dans le site (jamais dans `localStorage`) | RS256, clé privée seulement dans l'auth |
| Rafraîchissement | 7 jours (`JWT_REFRESH_TIME`) | cookie `httpOnly`, signé, `SameSite=Strict`, limité aux routes de l'auth | HS256 (`JWT_REFRESH_SECRET`) |
| Confirmation d'e-mail, réinitialisation du mot de passe | 1 h, 30 min | lien envoyé par e-mail | secrets dédiés |

```mermaid
sequenceDiagram
    participant S as Site
    participant A as Auth
    participant G as Gateway
    S->>A: POST /api/auth/sign-in
    A-->>S: jeton d'accès (corps) + cookie de rafraîchissement
    S->>G: GET /api/flows (Bearer jeton d'accès)
    G->>A: NATS auth.jwt.verify
    A-->>G: identifiant de l'utilisateur
    G-->>S: 200
    Note over S: 10 min plus tard, ou après un rechargement
    S->>A: POST /api/auth/refresh-access (cookie)
    A-->>S: nouveau jeton d'accès
    S->>A: POST /api/auth/logout
    A->>A: jetons révoqués (KV auth-revoked-tokens)
```

- Un rechargement de page restaure la session par
  `/api/auth/refresh-access` (`app/middleware/auth.global.ts`).
- Quand la gateway refuse un jeton (401/403), le site le rafraîchit une fois et
  rejoue l'appel, sinon il renvoie vers la connexion
  (`app/composables/useApiRequest.client.ts`).
- La déconnexion révoque les jetons dans le KV JetStream
  `auth-revoked-tokens`, partagé par toutes les instances de l'auth.
- Mots de passe : bcrypt.

## Connexion avec un fournisseur (OAuth)

Google, Microsoft, GitHub, Facebook et Apple. À chaque connexion, l'auth
tire un `state` aléatoire, lié au navigateur par un cookie signé limité au
chemin du retour ; le retour n'est accepté que si les deux correspondent. Le
jeton de rafraîchissement part ensuite en cookie, jamais dans l'URL.

- **Sign in with Apple** : retour en `form_post` (d'où un cookie
  `SameSite=None` pour Apple seulement), secret client ES256 signé à la
  volée, `id_token` vérifié avec les clés publiques d'Apple.
- **Application mobile** : le navigateur du système, PKCE et un code à usage
  unique, voir [Application mobile](Application-mobile.md).

## Comptes liés et jetons des fournisseurs

- Lier un compte (`GET /api/providers/<p>/add`) : la gateway signe un état
  qui porte l'utilisateur et expire (`PROVIDER_STATE_SECRET`), et le lie au
  navigateur par un cookie. Un retour sans état valide est refusé (403).
- Les jetons des fournisseurs sont chiffrés en base (AES-256-GCM,
  `TOKENS_ENCRYPTION_KEY`).
- Supprimer son compte publie `user.deleted` : providers et flows effacent les
  données de l'utilisateur.

## Webhooks

| Fournisseur | Vérification |
| --- | --- |
| Gmail (Pub/Sub) | `?token=` comparé en temps constant à `GMAIL_PUSH_TOKEN` |
| Microsoft Graph | `clientState` signé avec `MICROSOFT_WEBHOOK_SECRET`, qui porte l'utilisateur |

Seuls les scopes déclarés dans le manifeste du fournisseur sont acceptés ; les
autres reçoivent un 404.

## Limitation de débit

| Où | Limite |
| --- | --- |
| Gateway | 120 requêtes par minute et par IP, 600 pour les webhooks |
| Auth | 20 requêtes par minute et par IP (`NESTSV_AUTH_THROTTLE_*`), compteurs dans le KV `auth-rate-limit` |

Derrière Cloudflare et Traefik, l'IP réelle du client vient de
`k8s/cluster/traefik-config.yaml` et de `TRUST_PROXY`.

## Réseau et secrets

- NATS demande un jeton (`NATS_TOKEN`) ; il n'est pas exposé hors du cluster.
- Seuls Traefik (ports 80 et 443, ouverts aux plages de Cloudflare) et l'API
  Kubernetes sont exposés.
- Chaque service ne reçoit que ses propres secrets (un Secret Kubernetes par
  composant) ; le compte de déploiement n'a de droits que dans
  `tuxify-prod`. Voir [Déploiement](Deploiement.md).
- Aucun secret n'est versionné : les clés RS256 de développement sont
  générées par `backend/auth/scripts/generate-keys.sh`, GitGuardian vérifie
  chaque pull request.
