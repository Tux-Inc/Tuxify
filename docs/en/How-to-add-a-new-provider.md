[Français](../fr/Ajouter-un-nouveau-fournisseur.md) · **English**

# How to add a new provider

## Introduction

Tuxify being built on microservices, each provider (Google, GitHub,
Microsoft...) is a microservice of its own, in
`backend/external-providers/<name>`. Adding a provider does not change the
logic of the other services: it is **declared** in a manifest, then its
service answers on NATS.

**Main parts of a provider:**

- a **manifest**: its catalog (actions, reactions, inputs, outputs) and its
  webhooks;
- an **authentication** module (OAuth2) to link a user's account;
- an **access token** module (read, refresh);
- an **actions** module (the triggers);
- a **reactions** module (the steps a flow runs).

```mermaid
flowchart LR
    manifest["Manifest<br/>common/src/providers/todoist.ts"]
    registry["PROVIDERS<br/>common/src/providers-registry.ts"]
    service["todoist service<br/>backend/external-providers/todoist"]
    kv[("KV providers-catalog")]
    gw[Gateway]
    flows[Flows]
    manifest --> registry
    registry -- "allowed subjects" --> gw & flows
    service -- "on startup" --> kv
    kv -- catalog --> providers[Providers]
```

On this page, the example is a `todoist` provider. The `github` service is
the simplest one to copy.

## 1. Declare the manifest

`common/src/providers/todoist.ts`:

```ts
import { defineProvider } from "./define-provider.js";

export const TODOIST_PROVIDER = defineProvider({
    name: "todoist",
    title: "Todoist",
    image: "https://.../todoist.svg",
    description: "Todoist organises tasks and projects",
    actions: [
        {
            name: "provider.todoist.action.task.complete",
            type: "action",
            title: "Task completed",
            description: "Triggers when a task is completed",
            inputs: [],
            outputs: [
                { name: "taskId", title: "Id" },
                { name: "content", title: "Content" },
            ],
        },
    ],
    reactions: [
        {
            name: "provider.todoist.reaction.task.create",
            type: "reaction",
            title: "Create a task",
            description: "Adds a task to a project",
            inputs: [
                { name: "projectId", title: "Project", required: true },
                { name: "content", title: "Content", required: true },
            ],
            outputs: [{ name: "taskId", title: "Id" }],
        },
    ],
    // scopes accepted on POST /api/providers/todoist/action/<scope>
    webhooks: ["task.complete"],
});
```

Then:

- add it to `PROVIDERS` in `common/src/providers-registry.ts` (this is what
  allows its subjects in the gateway and the flows);
- export it from `common/src/index.ts`;
- add `"todoist"` to `HEALTH_SERVICES` in `common/src/health.ts`.

`defineProvider` checks the names when the module loads: each step is named
`provider.<name>.<action|reaction>.<segments>`, without duplicates. A mistake
fails at startup and in the tests.

## 2. Create the service

The simplest is to start from a copy of
[`backend/external-providers/github`](../../backend/external-providers/github),
then rename:

- `package.json`: `"name": "@tuxify/todoist"` (dependencies as `catalog:`,
  `"@tuxify/common": "workspace:*"`), then `pnpm install` at the root;
- `src/main.ts`: a NATS microservice (`natsConnection()`), the
  `ServiceLogger("todoist")` logger, the `RequestIdInterceptor` interceptor
  and the `serveHealth` probe;
- `src/health.controller.ts`: answers on `healthSubject("todoist")`.

On startup, the service writes its manifest to the catalog:

```ts
@Controller()
export class TodoistController implements OnApplicationBootstrap {
    private readonly logger = new Logger(TodoistController.name);

    onApplicationBootstrap(): void {
        void announceProvider(TODOIST_PROVIDER, this.logger);
    }
}
```

## 3. Authentication and tokens

Linking an account goes through the gateway and the providers service, which
relay to the provider's service:

```mermaid
sequenceDiagram
    participant S as Site
    participant G as Gateway
    participant P as Providers
    participant T as todoist service
    S->>G: GET /api/providers/todoist/add
    G->>P: providers.todoist.add {userId, state}
    P->>T: provider.todoist.add
    T-->>S: authorization URL (state signed by the gateway)
    S->>G: GET /api/providers/todoist/callback?code&state
    G->>P: providers.todoist.add.callback {code, userId}
    P->>T: provider.todoist.add.callback
    T-->>P: {accessToken, refreshToken, accountId, expiresAt}
    P->>P: tokens encrypted in the database
```

The service must therefore answer:

| Subject | Role |
| --- | --- |
| `provider.todoist.add` | return the authorization URL, with the received `state` as is |
| `provider.todoist.add.callback` | exchange the `code` for the tokens (`AddedProvider`) |
| `provider.todoist.refresh` | refresh the tokens of an account (`ProviderEntity`) or report them revoked (`RefreshRevoked`) |

To use a user's tokens, it asks the providers service on
`providers.todoist.getTokens` (or `getAllTokens` for every account,
`findByAccount` to find a user from their account at the provider).

## 4. Reactions

A reaction is a NATS request on its subject; the flows service sends
`{ userId, input }`, where `input` holds the inputs already resolved and
checked against the manifest. The reply becomes the output of the step.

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

- An error makes the step retry (5 s, 30 s, 2 min, 10 min); a reply must
  arrive within 30 s.
- A reaction may run again after the flows service stopped: it must cope
  with being called twice (see [Flows engine](Flows-engine.md)).

## 5. Actions (triggers)

When the event happens at the provider, the service publishes a trigger to
JetStream:

```ts
// module: { provide: FLOW_EVENTS_PUBLISHER, useValue: new FlowEventsPublisher() }
await this.flowEvents.publishTrigger(
    {
        userId,
        actionName: "provider.todoist.action.task.complete",
        data: { taskId: task.id, content: task.content },
    },
    `todoist.${userId}.${task.id}`, // deduplicated for 2 min
);
```

Two ways to learn that the event happened:

- **webhook**: the provider calls
  `POST /api/providers/todoist/action/task.complete`; the gateway checks that
  the scope is declared in the manifest and emits
  `provider.todoist.action.task.complete` with the received body. Add to the
  gateway the check of this provider's own secret (like `GMAIL_PUSH_TOKEN`
  for Google);
- **polling** (`@nestjs/schedule`), when the provider has no webhook.

## 6. Wire the service

| File | Addition |
| --- | --- |
| `docker-compose.yml` | `api_todoist` service (copy `api_github`) |
| `.env.example` | `NESTSV_TODOIST_*`, OAuth credentials |
| `k8s/production/todoist/deployment.yaml` | Deployment (copy `github/`), added to `kustomization.yaml` (resource and image) |
| `.github/workflows/build.yaml` | `tuxify-api-todoist` image in the matrix |
| `.github/workflows/deploy.yaml` | `tuxify-todoist` Secret with its credentials |
| provider console | callback URL `https://<domain>/api/providers/todoist/callback` |

The site has nothing to change: it reads the catalog from the API and shows
the new provider.

## 7. Tests

- a manifest test (like `backend/external-providers/google/src/catalog.spec.ts`):
  the declared actions, reactions and webhooks;
- the services with fake HTTP and NATS clients (see
  [Writing tests](Writing-tests.md)).

```bash
pnpm build && pnpm --filter @tuxify/todoist test
docker compose up -d api_todoist && curl -s localhost:3000/health
```

## Current catalog

Source: the manifests in [`common/src/providers`](../../common/src/providers),
served by `GET /api/providers/infos`.

| Provider | Actions | Reactions |
| --- | --- | --- |
| Google | Gmail email received | send a Gmail email, add a calendar event |
| GitHub | issue created (not wired yet) | create, comment, close, reopen an issue; add, remove a reaction on a comment; merge a branch |
| Microsoft | Outlook email received, To Do task added | OneNote page, Outlook email, To Do lists and tasks (create, delete) |
