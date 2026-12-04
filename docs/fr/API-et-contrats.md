**Français** · [English](../en/API-and-contracts.md)

# API et contrats

L'API publique a deux portes, derrière le même domaine :

| Préfixe | Service | Contenu |
| --- | --- | --- |
| `/api/auth/*`, `/api/users/*` | auth (Fastify) | inscription, connexion, sessions, OAuth, compte |
| `/api/*` | gateway (préfixe `/api` retiré par Traefik) | flows, fournisseurs, santé, contrat OpenAPI |

En développement : la gateway sur http://localhost:3000, l'auth sur
http://localhost:3010.

## Gateway

| Méthode et chemin | Jeton | Rôle |
| --- | --- | --- |
| `GET /flows` | oui | flows de l'utilisateur |
| `POST /flows` | oui | créer un flow |
| `GET /flows/{id}` · `PUT /flows/{id}` · `DELETE /flows/{id}` | oui | lire, remplacer, supprimer |
| `POST /flows/actions/{actionName}` | oui | déclencher à la main (202, voir [Moteur de flows](Moteur-de-flows.md)) |
| `GET /providers/infos` | non | catalogue des actions et réactions |
| `GET /providers` | oui | catalogue, avec les comptes liés de l'utilisateur |
| `GET /providers/{provider}/add` | oui | URL d'autorisation pour lier un compte |
| `GET /providers/{provider}/callback` | non (état signé) | retour du fournisseur, puis redirection vers le site |
| `DELETE /providers/{provider}` | oui | délier le compte |
| `POST /providers/{provider}/action/{scope}` | secret du webhook | notifications des fournisseurs (Gmail Pub/Sub, Microsoft Graph) |
| `GET /health` | non | santé de chaque service (503 si l'un d'eux est arrêté) |
| `GET /openapi.json` | non | contrat OpenAPI 3.1 |
| `GET /about.json` | non | résumé du catalogue (format du sujet Epitech) |

Le jeton est un jeton d'accès de l'auth, en `Authorization: Bearer <jeton>`.
Limite : 120 requêtes par minute et par IP (600 pour les webhooks).

## Contrats : Zod, OpenAPI et client typé

```mermaid
flowchart LR
    zod["Schémas Zod<br/>common/src/schemas/api.ts"]
    pipe["ZodValidationPipe<br/>(gateway)"]
    oas["openapi.json<br/>api-client/openapi.json"]
    types["Types TypeScript<br/>api-client/src/schema.d.ts"]
    client["createTuxifyClient()<br/>@tuxify/api-client"]
    zod --> pipe
    zod -- "z.toJSONSchema<br/>pnpm api:generate" --> oas
    oas -- openapi-typescript --> types
    types --> client
```

- Les schémas Zod de [`common/src/schemas`](../../common/src/schemas)
  valident chaque requête de la gateway (`ZodValidationPipe`) : un corps
  invalide reçoit un 400 avec un message par problème.
- Les mêmes schémas produisent le document OpenAPI (`z.toJSONSchema`), servi
  sur `GET /api/openapi.json`, puis les types du client
  [`@tuxify/api-client`](../../api-client/README.md).
- Après avoir changé un schéma ou une route : `pnpm api:generate`. La CI
  échoue si les fichiers générés ne sont pas à jour.
- L'auth garde class-validator et sa documentation Swagger ; elle n'est pas
  couverte par le client.

```ts
import { createTuxifyClient, type FlowBody } from "@tuxify/api-client";

const api = createTuxifyClient({
    baseUrl: "https://tuxify.tux-inc.com/api",
    accessToken: () => auth.accessToken,
});

const body: FlowBody = { name: "Mon flow", enabled: false, data: [] };
const { data, error } = await api.POST("/flows", { body });
if (error) console.log(error.message); // 400 : un message par problème
```

Le frontend n'utilise pas encore ce client : ses types écrits à la main
(`frontend/app/types/I*.ts`) sont appelés à être remplacés par ceux du client.

## Auth

| Méthode et chemin | Rôle |
| --- | --- |
| `POST /api/auth/sign-up` · `POST /api/auth/confirm-email` | inscription, confirmation de l'e-mail |
| `POST /api/auth/sign-in` | connexion : jeton d'accès dans la réponse, jeton de rafraîchissement en cookie |
| `POST /api/auth/refresh-access` | nouveau jeton d'accès à partir du cookie |
| `POST /api/auth/logout` | déconnexion (jetons révoqués) |
| `POST /api/auth/forgot-password` · `POST /api/auth/reset-password` · `PATCH /api/auth/update-password` | mot de passe |
| `GET /api/auth/me` · `GET /api/auth/providers` | utilisateur courant, méthodes de connexion liées |
| `GET /api/auth/ext/{google,microsoft,github,facebook,apple}` | connexion OAuth (`?client=app` depuis l'application mobile) |
| `POST /api/auth/ext/exchange` | échange du code à usage unique de l'application mobile |
| `GET /api/users/{idOrUsername}` · `PATCH /api/users` · `PATCH /api/users/email` · `DELETE /api/users` | compte |
| `GET /api/auth/health` | santé |

Le fonctionnement des sessions est décrit dans
[Sécurité et sessions](Securite-et-sessions.md).

## Entre les services (NATS)

Les services ne s'appellent jamais en HTTP entre eux : ils passent par NATS.
Principaux sujets :

| Sujet | Type | Émetteur → destinataire |
| --- | --- | --- |
| `auth.jwt.verify` | requête | gateway → auth |
| `flows.get`, `flow.create`, `flow.get`, `flow.update`, `flow.delete` | requête | gateway → flows |
| `infos.providers`, `providers` | requête | gateway → providers |
| `providers.<p>.add`, `providers.<p>.add.callback`, `providers.<p>.remove` | requête | gateway → providers |
| `provider.<p>.add`, `provider.<p>.add.callback`, `provider.<p>.refresh` | requête | providers → service du fournisseur |
| `providers.<p>.getTokens`, `providers.<p>.getAllTokens` | requête | service du fournisseur → providers |
| `provider.<p>.reaction.…` | requête | flows → service du fournisseur |
| `provider.<p>.action.<scope>` | évènement | gateway (webhook) → service du fournisseur |
| `user.created`, `user.reset_password`, `email.send` | évènement | auth → mailer |
| `user.deleted` | évènement | auth → providers, flows (suppression des données) |
| `health.<service>` | requête | gateway → chaque service |
| `events.flows.trigger`, `runs.flows.*` | JetStream | voir [Moteur de flows](Moteur-de-flows.md) |
