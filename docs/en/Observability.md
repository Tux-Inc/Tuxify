[Français](../fr/Observabilite.md) · **English**

# Observability

## Logs

Every service logs through the same logger (`ServiceLogger`, in
[`common/src/logger.ts`](../../common/src/logger.ts)):

- `LOG_LEVEL`: `fatal`, `error`, `warn`, `info` (default), `debug` or
  `verbose`;
- `LOG_FORMAT`: `json` (default when `NODE_ENV=production`, one object per
  line) or `text`.

The gateway gives each HTTP request an id (or keeps a valid `X-Request-Id`
sent by the client) and returns it in the `X-Request-Id` header. The id
travels in the headers of every NATS message, and each log line written for
that request carries it (`requestId` in JSON), in every service.

```json
{"level":"log","pid":42,"timestamp":1796323300018,"message":"Run 7c…: step r1 (provider.github.reaction.issue.create) of flow 5d…","context":"FlowRunner","service":"flows","requestId":"3f0c…","traceId":"8a1e…","spanId":"41b2…"}
```

```bash
# every line of one request, in production
kubectl -n tuxify-prod logs -l app.kubernetes.io/component=gateway --since=1h | grep '"requestId":"<id>"'
```

## Traces and metrics (OpenTelemetry)

Off unless `OTEL_EXPORTER_OTLP_ENDPOINT` is set. The services then send
their traces and metrics over OTLP/HTTP.

```mermaid
flowchart LR
    gw[Gateway] -- "NATS<br/>(traceparent in the headers)" --> flows[Flows]
    flows -- JetStream --> flows
    flows -- NATS --> github[GitHub]
    gw & flows & github -- OTLP/HTTP --> collector["Telemetry backend<br/>(Grafana, Tempo, Prometheus)"]
```

- One trace follows a request from the gateway, through NATS and JetStream,
  to the flows, the providers and the databases. JSON log lines carry
  `traceId` and `spanId`.
- Business metrics: `tuxify.flow.triggers`, `tuxify.flow.steps` (by provider
  and outcome), `tuxify.flow.step.duration`, `tuxify.flow.runs`.
- The services load it with `NODE_OPTIONS="--import @tuxify/common/telemetry"`
  (set in `docker-compose.yml` and the production image); it only starts in
  the `dist/main` process, never in tests or commands.

In development, Grafana with Tempo, Prometheus and Loki in one container:

```bash
echo "OTEL_EXPORTER_OTLP_ENDPOINT=http://tuxify-otel:4318" >> .env
docker compose --profile observability up -d
# http://localhost:3001 (admin / admin), Explore -> Tempo
```

In production, setting the `OTEL_EXPORTER_OTLP_ENDPOINT` variable is enough
(plus the `OTEL_EXPORTER_OTLP_HEADERS` secret if the backend needs a token);
the choice of backend (Grafana Cloud, Grafana in the cluster...) is still
open.

## Health

| Endpoint | Content |
| --- | --- |
| `GET /api/health` | every service asked in parallel on `health.<service>`; 503 if one is down, and the body names it |
| `GET /api/auth/health` | health of auth and its database |
| port `HEALTH_PORT` (3000) of each service | HTTP probe for Kubernetes, same result as `health.<service>` |

The deploy workflow checks `/api/health` after each release (see
[Deployment](Deployment.md)).
