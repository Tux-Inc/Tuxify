**Français** · [English](../en/Flows-engine.md)

# Moteur de flows

Un **flow** appartient à un utilisateur. Il commence par une **action**
(le déclencheur) et enchaîne une ou plusieurs **réactions**. Chaque étape
peut réutiliser une sortie d'une étape précédente.

Code : [`backend/flows/src/runs`](../../backend/flows/src/runs) (exécution),
[`common/src/flow-events.ts`](../../common/src/flow-events.ts) (streams),
[`common/src/schemas/api.ts`](../../common/src/schemas/api.ts) (format d'un flow).

## Un flow

```json
{
    "name": "Mails importants vers GitHub",
    "enabled": true,
    "data": [
        {
            "uuid": "a1",
            "type": "action",
            "name": "provider.google.action.gmail.receive",
            "inputs": [],
            "outputs": [{ "name": "subject" }, { "name": "body" }]
        },
        {
            "uuid": "r1",
            "type": "reaction",
            "name": "provider.github.reaction.issue.create",
            "inputs": [
                { "name": "owner", "value": "Tux-Inc" },
                { "name": "repository", "value": "Tuxify" },
                { "name": "title", "value": "{{flow.step.a1.subject}}" },
                { "name": "body", "value": "{{flow.step.a1.body}}" }
            ]
        }
    ]
}
```

- `name` d'une étape est un sujet NATS **déclaré dans le manifeste** d'un
  fournisseur (`provider.<fournisseur>.action.…` ou `…reaction.…`) : la gateway
  refuse tout autre nom, si bien qu'un flow ne peut jamais appeler un sujet
  interne.
- Une valeur `{{flow.step.<uuid>.<sortie>}}` est remplacée, à l'exécution, par
  la sortie `<sortie>` de l'étape `<uuid>`.
- Les entrées sont vérifiées par rapport au manifeste à l'enregistrement (un
  flow activé doit avoir toutes ses entrées obligatoires) et de nouveau à
  l'exécution, une fois les références remplacées.

## Exécution durable (NATS JetStream)

```mermaid
sequenceDiagram
    autonumber
    participant P as Fournisseur (google, microsoft)<br/>ou gateway (déclenchement manuel)
    participant E as Stream FLOW_EVENTS
    participant F as Service flows
    participant R as Stream FLOW_RUNS
    participant X as Service du fournisseur de la réaction
    participant M as MongoDB
    P->>E: events.flows.trigger {userId, actionName, data}
    E->>F: consommateur durable flows-triggers
    F->>M: flows activés de l'utilisateur qui commencent par actionName
    F->>R: runs.flows.step (une exécution par flow, étape 1)
    F-->>E: ack
    R->>F: consommateur durable flows-steps
    F->>X: requête NATS sur le sujet de la réaction (30 s max)
    X-->>F: sorties de la réaction
    F->>R: runs.flows.step (étape suivante, sorties cumulées)
    F-->>R: ack de l'étape
    Note over F,R: après la dernière étape : lastRun enregistré dans MongoDB
```

| Stream | Sujet | Contenu |
| --- | --- | --- |
| `FLOW_EVENTS` | `events.flows.trigger` | déclencheurs publiés par google, microsoft et la gateway |
| `FLOW_RUNS` | `runs.flows.step` | une étape à exécuter : copie des étapes du flow et sorties déjà obtenues |
| `FLOW_RUNS` | `runs.flows.dead` | exécutions abandonnées, avec la raison |

- **Rien ne se perd** : un déclencheur attend dans `FLOW_EVENTS` tant que le
  service flows est arrêté.
- **Pas de doublon** : un même évènement publié deux fois en moins de deux
  minutes (même identifiant à la source, par exemple l'identifiant du message
  Gmail) n'est stocké qu'une fois.
- **Chaque étape est acquittée seule.** Une étape qui échoue est rejouée
  après 5 s, 30 s, 2 min puis 10 min, **à partir de cette étape** (les
  réactions déjà faites ne sont pas refaites), puis part sur
  `runs.flows.dead`.
- **Erreur définitive** : un flow qui ne peut pas réussir tel quel (référence
  vers une sortie absente, réaction inconnue, entrée invalide) part
  directement sur `runs.flows.dead`.
- **Au moins une fois** : si le service s'arrête entre une réaction et son
  acquittement, cette réaction est rejouée. Les réactions doivent donc
  supporter d'être appelées deux fois.
- Les messages sont gardés 7 jours, ce qui permet d'inspecter une exécution
  qui a échoué.

## Déclencher un flow à la main

```bash
curl -X POST https://tuxify.tux-inc.com/api/flows/actions/provider.github.action.issue.create \
  -H "Authorization: Bearer <jeton d'accès>" \
  -H "Content-Type: application/json" \
  -d '{"issueNumber": 42, "title": "Test", "body": "Déclenché à la main"}'
# 202 {"queued": true}
```

Les flows activés de l'utilisateur qui commencent par cette action s'exécutent
en arrière-plan, avec ce corps comme sortie de l'action.

## Suivre une exécution

```bash
# en développement
docker compose logs -f api_flows
# en production
kubectl -n tuxify-prod logs deploy/tuxify-flows | grep -E "failed|abandoned"
```

Avec OpenTelemetry activé, une trace suit le déclencheur jusqu'à chaque
réaction, et les métriques `tuxify.flow.*` comptent les déclencheurs, les
étapes (par fournisseur et par résultat) et leur durée. Voir
[Observabilité](Observabilite.md).
