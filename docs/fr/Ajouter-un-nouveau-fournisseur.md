**Français** · [English](../en/How-to-add-a-new-provider.md)

# Ajouter un nouveau fournisseur

## Introduction

Tuxify étant basé sur une architecture microservices, chaque fournisseur
(Google, GitHub, Microsoft…) est un microservice à part entière, dans
`backend/external-providers/<nom>`. Ajouter un fournisseur ne demande pas de
modifier la logique des autres services : il se **déclare** dans un manifeste,
puis son service répond sur NATS.

**Caractéristiques principales d'un fournisseur :**

- un **manifeste** : son catalogue (actions, réactions, entrées, sorties) et
  ses webhooks ;
- un module d'**authentification** (OAuth2) pour lier le compte d'un
  utilisateur ;
- un module de **gestion des jetons d'accès** (lecture, rafraîchissement) ;
- un module d'**actions** (les déclencheurs) ;
- un module de **réactions** (les étapes qu'un flow exécute).

```mermaid
flowchart LR
    manifest["Manifeste<br/>common/src/providers/todoist.ts"]
    registry["PROVIDERS<br/>common/src/providers-registry.ts"]
    service["Service todoist<br/>backend/external-providers/todoist"]
    kv[("KV providers-catalog")]
    gw[Gateway]
    flows[Flows]
    manifest --> registry
    registry -- "sujets autorisés" --> gw & flows
    service -- "au démarrage" --> kv
    kv -- catalogue --> providers[Providers]
```

Dans cette page, l'exemple est un fournisseur `todoist`. Le service `github`
est le plus simple à recopier.

## 1. Déclarer le manifeste

`common/src/providers/todoist.ts` :

```ts
import { defineProvider } from "./define-provider.js";

export const TODOIST_PROVIDER = defineProvider({
    name: "todoist",
    title: "Todoist",
    image: "https://…/todoist.svg",
    description: "Todoist organise les tâches et les projets",
    actions: [
        {
            name: "provider.todoist.action.task.complete",
            type: "action",
            title: "Tâche terminée",
            description: "Se déclenche quand une tâche est terminée",
            inputs: [],
            outputs: [
                { name: "taskId", title: "Identifiant" },
                { name: "content", title: "Contenu" },
            ],
        },
    ],
    reactions: [
        {
            name: "provider.todoist.reaction.task.create",
            type: "reaction",
            title: "Créer une tâche",
            description: "Ajoute une tâche à un projet",
            inputs: [
                { name: "projectId", title: "Projet", required: true },
                { name: "content", title: "Contenu", required: true },
            ],
            outputs: [{ name: "taskId", title: "Identifiant" }],
        },
    ],
    // scopes acceptés sur POST /api/providers/todoist/action/<scope>
    webhooks: ["task.complete"],
});
```

Puis :

- l'ajouter à `PROVIDERS` dans `common/src/providers-registry.ts` (c'est ce
  qui autorise ses sujets dans la gateway et les flows) ;
- l'exporter dans `common/src/index.ts` ;
- ajouter `"todoist"` à `HEALTH_SERVICES` dans `common/src/health.ts`.

`defineProvider` vérifie les noms au chargement : chaque étape s'appelle
`provider.<nom>.<action|reaction>.<segments>`, sans doublon. Une erreur fait
échouer le démarrage et les tests.

## 2. Créer le service

Le plus simple est de partir d'une copie de
[`backend/external-providers/github`](../../backend/external-providers/github),
puis de renommer :

- `package.json` : `"name": "@tuxify/todoist"` (dépendances en `catalog:`,
  `"@tuxify/common": "workspace:*"`), puis `pnpm install` à la racine ;
- `src/main.ts` : un microservice NATS (`natsConnection()`), le logger
  `ServiceLogger("todoist")`, l'intercepteur `RequestIdInterceptor` et la
  sonde `serveHealth` ;
- `src/health.controller.ts` : répond sur `healthSubject("todoist")`.

Au démarrage, le service publie son manifeste dans le catalogue :

```ts
@Controller()
export class TodoistController implements OnApplicationBootstrap {
    private readonly logger = new Logger(TodoistController.name);

    onApplicationBootstrap(): void {
        void announceProvider(TODOIST_PROVIDER, this.logger);
    }
}
```

## 3. Authentification et jetons

Lier un compte passe par la gateway et le service providers, qui relaient vers
le service du fournisseur :

```mermaid
sequenceDiagram
    participant S as Site
    participant G as Gateway
    participant P as Providers
    participant T as Service todoist
    S->>G: GET /api/providers/todoist/add
    G->>P: providers.todoist.add {userId, state}
    P->>T: provider.todoist.add
    T-->>S: URL d'autorisation (state signé par la gateway)
    S->>G: GET /api/providers/todoist/callback?code&state
    G->>P: providers.todoist.add.callback {code, userId}
    P->>T: provider.todoist.add.callback
    T-->>P: {accessToken, refreshToken, accountId, expiresAt}
    P->>P: jetons chiffrés en base
```

Le service doit donc répondre à :

| Sujet | Rôle |
| --- | --- |
| `provider.todoist.add` | renvoyer l'URL d'autorisation, avec le `state` reçu tel quel |
| `provider.todoist.add.callback` | échanger le `code` contre les jetons (`AddedProvider`) |
| `provider.todoist.refresh` | rafraîchir les jetons d'un compte (`ProviderEntity`) ou signaler qu'ils sont révoqués (`RefreshRevoked`) |

Pour utiliser les jetons d'un utilisateur, il les demande au service
providers sur `providers.todoist.getTokens` (ou `getAllTokens` pour tous les
comptes, `findByAccount` pour retrouver un utilisateur à partir de son compte
chez le fournisseur).

## 4. Réactions

Une réaction est une requête NATS sur son sujet ; le service flows envoie
`{ userId, input }`, où `input` contient les entrées déjà résolues et
vérifiées par rapport au manifeste. La réponse devient la sortie de l'étape.

```ts
@MessagePattern("provider.todoist.reaction.task.create")
async createTask(
    @Payload() { userId, input }: CommonReactionInput<{ projectId: string; content: string }>,
): Promise<{ taskId: string }> {
    const { accessToken } = await this.tokens.getTokens(userId);
    const task = await this.api.createTask(accessToken, input);
    return { taskId: task.id };
}
```

- Une erreur fait rejouer l'étape (5 s, 30 s, 2 min, 10 min) ; une réponse doit
  arriver en moins de 30 s.
- Une réaction peut être rejouée après un arrêt du service flows : elle doit
  supporter d'être appelée deux fois (voir [Moteur de flows](Moteur-de-flows.md)).

## 5. Actions (déclencheurs)

Quand l'évènement se produit chez le fournisseur, le service publie un
déclencheur dans JetStream :

```ts
// module : { provide: FLOW_EVENTS_PUBLISHER, useValue: new FlowEventsPublisher() }
await this.flowEvents.publishTrigger(
    {
        userId,
        actionName: "provider.todoist.action.task.complete",
        data: { taskId: task.id, content: task.content },
    },
    `todoist.${userId}.${task.id}`, // dédoublonnage pendant 2 min
);
```

Deux façons de savoir que l'évènement s'est produit :

- **webhook** : le fournisseur appelle
  `POST /api/providers/todoist/action/task.complete` ; la gateway vérifie que
  le scope est déclaré dans le manifeste et émet
  `provider.todoist.action.task.complete` avec le corps reçu. Ajouter dans la
  gateway la vérification du secret propre à ce fournisseur (comme
  `GMAIL_PUSH_TOKEN` pour Google) ;
- **interrogation périodique** (`@nestjs/schedule`), quand le fournisseur n'a
  pas de webhook.

## 6. Brancher le service

| Fichier | Ajout |
| --- | --- |
| `docker-compose.yml` | service `api_todoist` (recopier `api_github`) |
| `.env.example` | `NESTSV_TODOIST_*`, identifiants OAuth |
| `k8s/production/todoist/deployment.yaml` | Deployment (recopier `github/`), ajouté à `kustomization.yaml` (ressource et image) |
| `.github/workflows/build.yaml` | image `tuxify-api-todoist` dans la matrice |
| `.github/workflows/deploy.yaml` | Secret `tuxify-todoist` avec ses identifiants |
| console du fournisseur | URL de retour `https://<domaine>/api/providers/todoist/callback` |

Le site n'a rien à changer : il lit le catalogue sur l'API et affiche le
nouveau fournisseur.

## 7. Tests

- un test du manifeste (comme `backend/external-providers/google/src/catalog.spec.ts`) :
  les actions, réactions et webhooks déclarés ;
- les services avec des clients HTTP et NATS simulés (voir
  [Écrire des tests](Ecrire-des-tests.md)).

```bash
pnpm build && pnpm --filter @tuxify/todoist test
docker compose up -d api_todoist && curl -s localhost:3000/health
```

## Catalogue actuel

Source : les manifestes de [`common/src/providers`](../../common/src/providers),
servis par `GET /api/providers/infos`.

| Fournisseur | Actions | Réactions |
| --- | --- | --- |
| Google | e-mail Gmail reçu | envoyer un e-mail Gmail, ajouter un évènement d'agenda |
| GitHub | issue créée (pas encore branchée) | créer, commenter, fermer, rouvrir une issue ; ajouter, retirer une réaction à un commentaire ; fusionner une branche |
| Microsoft | e-mail Outlook reçu, tâche To Do ajoutée | page OneNote, e-mail Outlook, listes et tâches To Do (créer, supprimer) |
