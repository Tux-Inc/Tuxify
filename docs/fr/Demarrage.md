**Français** · [English](../en/Getting-started.md)

# Démarrage

## Prérequis

- Node.js 24 (voir `.nvmrc`)
- pnpm 12 (la version exacte est fixée dans `package.json`, champ
  `packageManager` ; `corepack enable` l'installe)
- Docker avec Docker Compose
- Pour l'application mobile : Java 21 et Android Studio, Xcode sur macOS (voir
  [Application mobile](Application-mobile.md))

## Installation

Le dépôt est un espace de travail pnpm : le frontend, chaque service backend
et le paquet partagé `common` s'installent ensemble, avec un seul fichier de
verrouillage.

```bash
git clone https://github.com/Tux-Inc/Tuxify.git && cd Tuxify
pnpm install
```

| Dossier | Contenu |
| --- | --- |
| `frontend/` | site web et application mobile (Nuxt 4, Nuxt UI 4, Capacitor 9) |
| `backend/` | microservices NestJS : `gateway`, `auth`, `flows`, `providers`, `mailer`, `external-providers/{google,github,microsoft}` |
| `common/` | `@tuxify/common` : types, schémas Zod, manifestes des fournisseurs, outils NATS, télémétrie |
| `api-client/` | `@tuxify/api-client` : client typé de l'API de la gateway |
| `k8s/` | manifestes Kubernetes de production |
| `docs/` | cette documentation |

## Lancer la pile complète

```bash
cp .env.example .env                       # puis l'adapter si besoin
./backend/auth/scripts/generate-keys.sh    # paire de clés RS256 de l'auth, jamais versionnée
docker compose up -d
```

Chaque service attend que ses bases soient prêtes (healthchecks). Les schémas
des bases sont créés et mis à jour par les migrations au démarrage de l'auth
et de providers.

| Adresse | Service |
| --- | --- |
| http://localhost:8080 | site (`nuxt dev`) |
| http://localhost:3000 | gateway (`/health`, `/openapi.json`) |
| http://localhost:3010 | auth (`/api/auth/...`) |
| http://localhost:8222 | supervision de NATS |
| `localhost:5432`, `localhost:27017` | Postgres, MongoDB |
| http://localhost:3001 | Grafana, avec `--profile observability` (voir [Observabilité](Observabilite.md)) |

Pour ne lancer qu'une partie de la pile, nommer les services voulus : leurs
dépendances démarrent avec eux.

```bash
docker compose up -d api_gateway api_auth api_flows   # l'API sans les fournisseurs
docker compose up -d frontend                          # frontend + gateway + NATS
```

Tous les services Node partagent une image de développement
(`Dockerfile.dev`) qui contient l'espace de travail installé ; seuls les
sources sont montés, et les changements sont pris en compte à chaud.
Reconstruire l'image après avoir changé un `package.json`, le fichier de
verrouillage ou `common` :

```bash
docker compose build
```

## Commandes utiles

Depuis la racine du dépôt :

| Commande | Rôle |
| --- | --- |
| `pnpm build` | construire chaque service backend |
| `pnpm build:frontend` | générer le site statique |
| `pnpm test` · `pnpm test:e2e` · `pnpm typecheck` | tests (voir [Écrire des tests](Ecrire-des-tests.md)) |
| `pnpm lint` · `pnpm format` | lint et formatage (voir [Règles de code](Regles-de-code.md)) |
| `pnpm api:generate` | régénérer le document OpenAPI et le client typé |
| `pnpm --filter @tuxify/auth start:dev` | lancer un service hors Docker, en mode watch |
| `pnpm --filter @tuxify/frontend dev` | lancer le site hors Docker |

## Configuration

Toute la configuration locale est dans `.env` (modèle commenté :
[`.env.example`](../../.env.example)). Les identifiants OAuth des
fournisseurs (Google, Microsoft, GitHub, Apple) sont facultatifs en local :
sans eux, la connexion et la liaison correspondantes sont désactivées.

En production, les mêmes réglages viennent des Variables et des Secrets
GitHub (voir [Déploiement](Deploiement.md)).

## En cas de problème

| Symptôme | Piste |
| --- | --- |
| Un port est déjà pris | un autre projet local l'utilise : lancer avec `docker compose -p tuxify-test` et un fichier d'override qui change `ports` |
| Un service redémarre en boucle après un changement de dépendances | `docker compose build` puis `docker compose up -d` |
| `GET localhost:3000/health` répond 503 | le corps nomme le service arrêté : `docker compose logs <service>` |
