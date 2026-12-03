[Français](../fr/Architecture-du-projet.md) · **English**

# Project architecture

## Introduction

Tuxify being a complex project, it is important to understand its
architecture well. That is why we decided to write this page, which explains
the architecture of the project.

```mermaid
flowchart LR
    subgraph Clients
        web["Website<br/>(Nuxt, generated)"]
        app["Mobile app<br/>(Capacitor)"]
    end
    subgraph Kubernetes
        traefik{{Traefik}}
        gw[Gateway]
        auth[Auth]
        subgraph Bus["NATS + JetStream"]
            nats(("NATS"))
        end
        providers[Providers]
        flows[Flows]
        mailer[Mailer]
        google[Google]
        github[GitHub]
        microsoft[Microsoft]
        pg[("Postgres<br/>tuxify · providers")]
        mongo[("MongoDB<br/>flows")]
    end
    web & app -- HTTPS --> traefik
    traefik -- "/api/auth/*" --> auth
    traefik -- "/api/*" --> gw
    gw <--> nats
    auth <--> nats
    providers <--> nats
    flows <--> nats
    mailer <--> nats
    google <--> nats
    github <--> nats
    microsoft <--> nats
    auth --- pg
    providers --- pg
    flows --- mongo
```

## Frontend architecture

The code is in [`frontend/`](../../frontend); its [README](../../frontend/README.md)
details the folders and the configuration.

### Components

Tuxify is built on a component architecture. The project uses the VueJS
framework (Vue 3, with Nuxt 4), which makes reusable components. This makes
the project easier to maintain and to evolve. The interface components come
from Nuxt UI 4 (Tailwind CSS 4); the components of the app itself are in
`app/components/App/`.

### Pre-rendering (static generation)

In 2023, the site was rendered on the server (Server Side Rendering, SSR): a
Node server generated the content for each request, which helped search
engines and loading time.

Today, the site is **pre-rendered** at build time (`nuxt generate`): each
public page is generated once as HTML and served by nginx. Search engines and
the first paint keep the benefits of SSR, without a Node server in
production. The app pages that depend on the user (`/app/flows/<id>`) go
through the SPA fallback (`200.html`).

The same site, built with `NUXT_IS_CAPACITOR=true`, is embedded in the mobile
app (see [Mobile app](Mobile-app.md)).

### Performance and SEO

Tuxify puts real care into performance and SEO. The project uses the
NuxtImage module, which produces images optimised for the web. The font (DM
Sans) and the icons are bundled into the site: no request to Google Fonts or
to the Iconify API, which speeds up loading and lets the mobile app work
offline.

> In 2023, the project also used the NuxtLazyLoad module to load images on
> demand; it is no longer used since the move to Nuxt 4.

## Backend architecture

### Microservices

The project is built on a microservice architecture. Unlike a monolith, a
microservice architecture splits the project into several independent
services. Each service is responsible for one part of the project. This makes
the project easier to maintain and to evolve.

For more on microservices, see this document by Google Cloud:
[What is microservice architecture?](https://cloud.google.com/learn/what-is-microservices-architecture)
or the [Microservices.io](https://microservices.io/) site.

Every service is written in TypeScript with NestJS 12 (ESM modules) and
shares the [`@tuxify/common`](../../common) package: types, Zod schemas,
provider manifests, logging, NATS connection, telemetry.

### Service abstraction

To ease the communication between services, we chose a service abstraction
concept. It assumes that each service is independent and does not need to
know the others. That is why we set up event-based communication. Each
service can publish events and subscribe to events. Services do not need to
know each other, nor to handle communication errors between them.

For more on this concept, see this document by TIBCO:
[Event-Driven Microservices](https://www.tibco.com/reference-center/what-is-event-driven-architecture).

Some services still depend on others, though. Mainly the authentication,
which lets the other services identify a request and know whether the user is
signed in (the gateway asks it to check each token on the `auth.jwt.verify`
subject).

### Applied to Tuxify

For Tuxify, we split the project into several microservices. They talk with
the NATS protocol (see [NATS.io](https://nats.io/)). It is asynchronous:
services are not blocked while they talk to each other.

NATS offers two ways to exchange, both used:

- **request / reply** (`send` in NestJS, `@MessagePattern`): the gateway asks
  the flows service for the list of flows and waits for its answer;
- **event** (`emit`, `@EventPattern`): auth publishes `user.created` and the
  mailer sends the confirmation email, without auth waiting.

In 2023, we wrote that NATS had a queue system that kept messages from being
lost when a service was down. That held for sharing work between instances,
but a plain NATS message is lost when nobody listens. Since 2026, what must
not be lost goes through **JetStream**, the persistence layer of NATS:

| JetStream storage | Content |
| --- | --- |
| Stream `FLOW_EVENTS` | flow triggers, kept until the flows service has handled them |
| Stream `FLOW_RUNS` | one flow step per message, retried on failure (see [Flows engine](Flows-engine.md)) |
| KV `auth-revoked-tokens` | revoked tokens (sign-out), shared by the auth instances |
| KV `auth-rate-limit` | rate limit counters of auth |
| KV `auth-oauth-exchange` | one-time codes of the sign-in from the mobile app |
| KV `providers-catalog` | manifest of each provider, written when its service starts |

Each message also carries, in its headers, the id of the original HTTP
request and the OpenTelemetry trace context (see [Observability](Observability.md)).

The figure below shows the architecture of Tuxify as we designed it in 2023.
Each service is a rectangle; arrows are the communications between services.
The diagram at the top of the page shows it today.

![Architecture of Tuxify in 2023](../assets/png/backend-architecture.png)

**Gateway**: entry point of the API (`/api`, prefix removed by Traefik). It
validates the requests (Zod schemas), checks the access token, then forwards
to the services over NATS. It publishes its contract (`GET /api/openapi.json`,
see [API and contracts](API-and-contracts.md)) and aggregates the health of
every service (`GET /api/health`).

**Auth**: manages the users. It creates, updates and deletes users, handles
their sessions and the OAuth sign-in with the providers (Google, Microsoft,
GitHub, Facebook, Apple). It is the only service called directly over HTTP
(`/api/auth`), with Fastify. Data: Postgres (`tuxify`, MikroORM). See
[Security and sessions](Security-and-sessions.md).

**Providers**: manages the providers. It keeps the links between users and
their external accounts, with their access tokens encrypted, and serves the
catalog of the available actions and reactions (read from the
`providers-catalog` KV). Data: Postgres (`providers`, TypeORM).

**Flows**: manages the flows. It creates, updates and deletes the flows of a
user, and runs them: on each trigger, it runs the reactions of the matching
flows, one step after the other. Data: MongoDB (Mongoose) and JetStream.

**Mailer**: sends the account emails (confirmation, forgotten password) on
auth events.

**External providers (group)**: these services talk to the external
providers (Google, GitHub, Microsoft). Each one handles one provider and has
an OAuth module for it, an access token module, an actions module and a
reactions module. What it can do is declared once in its manifest (see
[How to add a new provider](How-to-add-a-new-provider.md)).

## Data

| Store | Service | Content |
| --- | --- | --- |
| Postgres, database `tuxify` | auth | users, OAuth sign-in accounts (migrations in `backend/auth/src/migrations`) |
| Postgres, database `providers` | providers | linked external accounts and encrypted tokens (AES-256-GCM) (migrations in `backend/providers/src/migrations`) |
| MongoDB | flows | users' flows and the date of their last run |
| NATS JetStream | flows, auth, providers | streams and KV above |

## Production

In production, each service is a Kubernetes Deployment (k3s) behind Traefik
and Cloudflare. See [Deployment](Deployment.md).
