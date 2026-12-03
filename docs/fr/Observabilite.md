**Français** · [English](../en/Observability.md)

# Observabilité

## Journaux

Chaque service journalise avec le même logger (`ServiceLogger`, dans
[`common/src/logger.ts`](../../common/src/logger.ts)) :

- `LOG_LEVEL` : `fatal`, `error`, `warn`, `info` (par défaut), `debug` ou
  `verbose` ;
- `LOG_FORMAT` : `json` (par défaut quand `NODE_ENV=production`, un objet par
  ligne) ou `text`.

La gateway donne un identifiant à chaque requête HTTP (ou garde un
`X-Request-Id` valide envoyé par le client) et le renvoie dans l'en-tête
`X-Request-Id`. L'identifiant voyage dans les en-têtes de chaque message NATS,
et chaque ligne de journal écrite pour cette requête le porte (`requestId` en
JSON), dans tous les services.

```json
{"level":"log","pid":42,"timestamp":1796323300018,"message":"Run 7c…: step r1 (provider.github.reaction.issue.create) of flow 5d…","context":"FlowRunner","service":"flows","requestId":"3f0c…","traceId":"8a1e…","spanId":"41b2…"}
```

```bash
# toutes les lignes d'une requête, en production
kubectl -n tuxify-prod logs -l app.kubernetes.io/component=gateway --since=1h | grep '"requestId":"<id>"'
```

## Traces et métriques (OpenTelemetry)

Désactivé tant que `OTEL_EXPORTER_OTLP_ENDPOINT` n'est pas défini. Les
services envoient alors leurs traces et leurs métriques en OTLP/HTTP.

```mermaid
flowchart LR
    gw[Gateway] -- "NATS<br/>(traceparent dans les en-têtes)" --> flows[Flows]
    flows -- JetStream --> flows
    flows -- NATS --> github[GitHub]
    gw & flows & github -- OTLP/HTTP --> collector["Backend de télémétrie<br/>(Grafana, Tempo, Prometheus)"]
```

- Une trace suit une requête depuis la gateway, à travers NATS et JetStream,
  jusqu'aux flows, aux fournisseurs et aux bases de données. Les lignes de
  journal JSON portent `traceId` et `spanId`.
- Métriques métier : `tuxify.flow.triggers`, `tuxify.flow.steps` (par
  fournisseur et par résultat), `tuxify.flow.step.duration`,
  `tuxify.flow.runs`.
- Les services la chargent avec
  `NODE_OPTIONS="--import @tuxify/common/telemetry"` (dans
  `docker-compose.yml` et l'image de production) ; elle ne s'active que dans
  le processus `dist/main`, jamais dans les tests ou les commandes.

En développement, Grafana avec Tempo, Prometheus et Loki dans un seul
conteneur :

```bash
echo "OTEL_EXPORTER_OTLP_ENDPOINT=http://tuxify-otel:4318" >> .env
docker compose --profile observability up -d
# http://localhost:3001 (admin / admin), Explore -> Tempo
```

En production, il suffit de définir la variable `OTEL_EXPORTER_OTLP_ENDPOINT`
(et le secret `OTEL_EXPORTER_OTLP_HEADERS` si le backend demande un jeton) ;
le choix du backend (Grafana Cloud, Grafana dans le cluster…) reste ouvert.

## Santé

| Point d'entrée | Contenu |
| --- | --- |
| `GET /api/health` | chaque service interrogé en parallèle sur `health.<service>` ; 503 si l'un est arrêté, et le corps le nomme |
| `GET /api/auth/health` | santé de l'auth et de sa base |
| port `HEALTH_PORT` (3000) de chaque service | sonde HTTP pour Kubernetes, même résultat que `health.<service>` |

Le workflow de déploiement vérifie `/api/health` après chaque mise en
production (voir [Déploiement](Deploiement.md)).
