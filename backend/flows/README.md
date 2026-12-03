# Flows

Stores the users' flows and runs them: when an action fires, it calls the reactions of the matching flows in order, with the outputs of the previous steps.

Storage: MongoDB (Mongoose).

## Durable execution (NATS JetStream)

| Stream | Subject | Content |
| --- | --- | --- |
| `FLOW_EVENTS` | `events.flows.trigger` | triggers, published by google, microsoft and the gateway (manual trigger) |
| `FLOW_RUNS` | `runs.flows.step` | one message per step to run (copy of the flow's steps, outputs so far) |
| `FLOW_RUNS` | `runs.flows.dead` | runs abandoned, with the reason |

- A trigger waits in `FLOW_EVENTS` while this service is down. The same event published twice within two minutes (same source id, e.g. the Gmail message id) is stored once.
- Each step is acknowledged on its own once its reaction answered. A failing step is retried after 5 s, 30 s, 2 min and 10 min, from that step only; then it goes to `runs.flows.dead`. A flow that cannot succeed (invalid reference, unknown reaction) goes there at once.
- At least once: if the service stops between a reaction and its acknowledgement, that reaction runs again.
- Messages are kept 7 days. Code: `src/runs/` (consumers `flows-triggers` and `flows-steps`).

## Development

From the repository root (see the main [README](../../README.md) for the environment and Docker Compose):

```bash
pnpm --filter @tuxify/flows start:dev   # watch mode
pnpm --filter @tuxify/flows test        # unit tests
```
