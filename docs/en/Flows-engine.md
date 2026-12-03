[Français](../fr/Moteur-de-flows.md) · **English**

# Flows engine

A **flow** belongs to a user. It starts with an **action** (the trigger) and
runs one or more **reactions**. Each step can reuse an output of a previous
step.

Code: [`backend/flows/src/runs`](../../backend/flows/src/runs) (execution),
[`common/src/flow-events.ts`](../../common/src/flow-events.ts) (streams),
[`common/src/schemas/api.ts`](../../common/src/schemas/api.ts) (shape of a flow).

## A flow

```json
{
    "name": "Important emails to GitHub",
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

- The `name` of a step is a NATS subject **declared in the manifest** of a
  provider (`provider.<provider>.action.…` or `…reaction.…`): the gateway
  rejects any other name, so a flow can never call an internal subject.
- A value `{{flow.step.<uuid>.<output>}}` is replaced, when the flow runs, by
  the output `<output>` of step `<uuid>`.
- Inputs are checked against the manifest when the flow is saved (an enabled
  flow must have all its required inputs) and again when it runs, once the
  references are resolved.

## Durable execution (NATS JetStream)

```mermaid
sequenceDiagram
    autonumber
    participant P as Provider (google, microsoft)<br/>or gateway (manual trigger)
    participant E as Stream FLOW_EVENTS
    participant F as Flows service
    participant R as Stream FLOW_RUNS
    participant X as Service of the reaction's provider
    participant M as MongoDB
    P->>E: events.flows.trigger {userId, actionName, data}
    E->>F: durable consumer flows-triggers
    F->>M: enabled flows of the user that start with actionName
    F->>R: runs.flows.step (one run per flow, step 1)
    F-->>E: ack
    R->>F: durable consumer flows-steps
    F->>X: NATS request on the reaction subject (30 s max)
    X-->>F: outputs of the reaction
    F->>R: runs.flows.step (next step, outputs so far)
    F-->>R: ack of the step
    Note over F,R: after the last step: lastRun recorded in MongoDB
```

| Stream | Subject | Content |
| --- | --- | --- |
| `FLOW_EVENTS` | `events.flows.trigger` | triggers, published by google, microsoft and the gateway |
| `FLOW_RUNS` | `runs.flows.step` | one step to run: copy of the flow's steps and the outputs so far |
| `FLOW_RUNS` | `runs.flows.dead` | abandoned runs, with the reason |

- **Nothing is lost**: a trigger waits in `FLOW_EVENTS` while the flows
  service is down.
- **No duplicates**: the same event published twice within two minutes (same
  id at the source, e.g. the Gmail message id) is stored once.
- **Each step is acknowledged on its own.** A failing step is retried after
  5 s, 30 s, 2 min and 10 min, **from that step** (reactions already done are
  not run again), then goes to `runs.flows.dead`.
- **Permanent errors**: a flow that cannot succeed as it is (reference to a
  missing output, unknown reaction, invalid input) goes to `runs.flows.dead`
  at once.
- **At least once**: if the service stops between a reaction and its
  acknowledgement, that reaction runs again. Reactions must therefore cope
  with being called twice.
- Messages are kept 7 days, so a failed run can be inspected.

## Triggering a flow by hand

```bash
curl -X POST https://tuxify.tux-inc.com/api/flows/actions/provider.github.action.issue.create \
  -H "Authorization: Bearer <access token>" \
  -H "Content-Type: application/json" \
  -d '{"issueNumber": 42, "title": "Test", "body": "Triggered by hand"}'
# 202 {"queued": true}
```

The enabled flows of the user that start with this action run in the
background, with this body as the output of the action.

## Following a run

```bash
# in development
docker compose logs -f api_flows
# in production
kubectl -n tuxify-prod logs deploy/tuxify-flows | grep -E "failed|abandoned"
```

With OpenTelemetry on, one trace follows the trigger to each reaction, and
the `tuxify.flow.*` metrics count the triggers, the steps (by provider and
outcome) and their duration. See [Observability](Observability.md).
