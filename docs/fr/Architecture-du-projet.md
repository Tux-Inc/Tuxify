**Français** · [English](../en/Project-architecture.md)

# Architecture du projet

## Introduction

Tuxify étant un projet complexe, il est important de bien comprendre
l'architecture du projet. C'est pourquoi nous avons décidé de créer cette page
qui explique l'architecture du projet.

```mermaid
flowchart LR
    subgraph Clients
        web["Site web<br/>(Nuxt, généré)"]
        app["Application mobile<br/>(Capacitor)"]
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

## Architecture frontend

Le code est dans [`frontend/`](../../frontend) ; son [README](../../frontend/README.md)
détaille les dossiers et la configuration.

### Composants

Le projet Tuxify est basé sur une architecture en composants. En effet, le
projet utilise le framework VueJS (Vue 3, avec Nuxt 4) qui permet de créer des
composants réutilisables. Cela permet de faciliter la maintenance et
l'évolution du projet. Les composants d'interface viennent de Nuxt UI 4
(Tailwind CSS 4) ; les composants propres à l'application sont dans
`app/components/App/`.

### Pré-rendu (génération statique)

En 2023, le site était rendu côté serveur (Server Side Rendering, SSR) : le
contenu était généré par un serveur Node à chaque requête, ce qui améliorait le
référencement et le temps de chargement.

Aujourd'hui, le site est **pré-rendu** à la construction (`nuxt generate`) :
chaque page publique est générée une fois en HTML et servie par nginx. Le
référencement et le premier affichage gardent les avantages du SSR, sans
serveur Node en production. Les pages de l'application qui dépendent de
l'utilisateur (`/app/flows/<id>`) passent par le fallback SPA (`200.html`).

Ce même site, construit avec `NUXT_IS_CAPACITOR=true`, est embarqué dans
l'application mobile (voir [Application mobile](Application-mobile.md)).

### Optimisation des performances et SEO

Tuxify marque un véritable point sur l'optimisation des performances et le
SEO. Le projet utilise le module NuxtImage qui génère des images optimisées
pour le web. La police (DM Sans) et les icônes sont embarquées dans le site :
aucune requête vers Google Fonts ni vers l'API Iconify, ce qui accélère le
chargement et permet à l'application mobile de fonctionner hors ligne.

> En 2023, le projet utilisait aussi le module NuxtLazyLoad pour charger les
> images à la demande ; il n'est plus utilisé depuis la migration vers Nuxt 4.

## Architecture backend

### Microservices

L'architecture du projet est basée sur une architecture en microservices.
Contrairement à une architecture monolithique, une architecture en
microservices permet de découper le projet en plusieurs services indépendants.
Chaque service est responsable d'une partie du projet. Cela permet de
faciliter la maintenance et l'évolution du projet.

Vous pouvez vous référer à ce document rédigé par Google Cloud pour plus
d'informations sur l'architecture en microservices :
[What is microservice architecture?](https://cloud.google.com/learn/what-is-microservices-architecture)
ou encore au site [Microservices.io](https://microservices.io/).

Tous les services sont écrits en TypeScript avec NestJS 12 (modules ESM) et
partagent le paquet [`@tuxify/common`](../../common) : types, schémas Zod,
manifestes des fournisseurs, journalisation, connexion NATS, télémétrie.

### Concept d'abstraction des services

Pour faciliter la communication entre les services, nous avons décidé de mettre
en place un concept d'abstraction des services. Ce concept part du principe que
chaque service est indépendant et n'a pas forcément besoin de connaître les
autres services. C'est pourquoi nous avons décidé de mettre en place un système
de communication par évènements. Chaque service peut publier des évènements et
s'abonner à des évènements. Cela permet de ne pas avoir à connaître les autres
services et de ne pas avoir à gérer les erreurs de communication entre les
services.

Vous pouvez vous référer à ce document rédigé par TIBCO pour plus
d'informations sur le concept d'abstraction des services :
[Event-Driven Microservices](https://www.tibco.com/reference-center/what-is-event-driven-architecture).

Cependant certains services gardent parfois une dépendance avec d'autres
services. Notamment l'authentification, qui permet aux autres services
d'identifier la demande et de savoir si l'utilisateur est authentifié ou non
(la gateway lui demande de vérifier chaque jeton sur le sujet
`auth.jwt.verify`).

### Application à Tuxify

Dans le cas de Tuxify, nous avons décidé de découper le projet en plusieurs
microservices. Pour ce qui est de la communication entre les services, nous
avons décidé d'utiliser le protocole NATS (voir [NATS.io](https://nats.io/)).
Ce protocole permet de faire de la communication asynchrone entre les services.
Cela permet de ne pas bloquer les services lorsqu'ils communiquent entre eux.

NATS offre deux façons d'échanger, toutes deux utilisées :

- **requête / réponse** (`send` côté NestJS, `@MessagePattern`) : la gateway
  demande la liste des flows au service flows et attend sa réponse ;
- **évènement** (`emit`, `@EventPattern`) : l'auth publie `user.created` et le
  mailer envoie l'e-mail de confirmation, sans que l'auth attende.

En 2023, nous écrivions que NATS intégrait un système de file d'attente qui
évitait de perdre les messages si un service était indisponible. C'était vrai
pour la répartition entre plusieurs instances, mais un message NATS simple est
perdu si personne ne l'écoute. Depuis 2026, ce qui ne doit pas se perdre passe
par **JetStream**, la persistance de NATS :

| Stockage JetStream | Contenu |
| --- | --- |
| Stream `FLOW_EVENTS` | les déclencheurs des flows, gardés tant que le service flows ne les a pas traités |
| Stream `FLOW_RUNS` | une étape de flow par message, rejouée en cas d'échec (voir [Moteur de flows](Moteur-de-flows.md)) |
| KV `auth-revoked-tokens` | jetons révoqués (déconnexion), partagés entre les instances de l'auth |
| KV `auth-rate-limit` | compteurs de limitation de débit de l'auth |
| KV `auth-oauth-exchange` | codes à usage unique de la connexion depuis l'application mobile |
| KV `providers-catalog` | manifeste de chaque fournisseur, publié au démarrage de son service |

Chaque message porte aussi, dans ses en-têtes, l'identifiant de la requête
HTTP d'origine et le contexte de trace OpenTelemetry (voir
[Observabilité](Observabilite.md)).

La figure ci-dessous représente l'architecture du projet Tuxify telle que nous
l'avions conçue en 2023. Chaque service est représenté par un rectangle. Les
flèches représentent les communications entre les services. Le schéma en haut
de page la représente aujourd'hui.

![Architecture du projet Tuxify en 2023](../assets/png/backend-architecture.png)

**Gateway** : ce service est le point d'entrée de l'API (`/api`, préfixe retiré
par Traefik). Il valide les requêtes (schémas Zod), vérifie le jeton d'accès,
puis transmet aux services concernés par NATS. Il publie son contrat
(`GET /api/openapi.json`, voir [API et contrats](API-et-contrats.md)) et
agrège la santé de tous les services (`GET /api/health`).

**Auth** : ce service est responsable de la gestion des utilisateurs. Il permet
de créer, modifier et supprimer des utilisateurs. Il gère également les
sessions des utilisateurs ainsi que la connexion OAuth auprès des différents
fournisseurs (Google, Microsoft, GitHub, Facebook, Apple). C'est le seul
service appelé directement en HTTP (`/api/auth`), avec Fastify. Données :
Postgres (`tuxify`, MikroORM). Voir [Sécurité et sessions](Securite-et-sessions.md).

**Providers** : ce service est responsable de la gestion des fournisseurs. Il
garde les liens entre les utilisateurs et leurs comptes externes, avec leurs
jetons d'accès chiffrés, et sert le catalogue des actions et réactions
disponibles (lu dans le KV `providers-catalog`). Données : Postgres
(`providers`, TypeORM).

**Flows** : ce service est responsable de la gestion des flows. Il permet de
créer, modifier et supprimer les flows d'un utilisateur, et il les exécute :
à chaque déclencheur, il lance les réactions des flows concernés, une étape
après l'autre. Données : MongoDB (Mongoose) et JetStream.

**Mailer** : envoie les e-mails du compte (confirmation, mot de passe oublié)
sur les évènements de l'auth.

**External providers (groupe)** : ces services font le lien avec les
fournisseurs externes (Google, GitHub, Microsoft). Chaque service est
responsable d'un fournisseur et embarque un module d'authentification OAuth
pour le fournisseur concerné, un module de gestion des jetons d'accès, un
module d'actions et un module de réactions. Ce qu'il sait faire est déclaré une
fois dans son manifeste (voir [Ajouter un nouveau fournisseur](Ajouter-un-nouveau-fournisseur.md)).

## Données

| Base | Service | Contenu |
| --- | --- | --- |
| Postgres, base `tuxify` | auth | utilisateurs, comptes OAuth de connexion (migrations dans `backend/auth/src/migrations`) |
| Postgres, base `providers` | providers | comptes externes liés et jetons chiffrés (AES-256-GCM) (migrations dans `backend/providers/src/migrations`) |
| MongoDB | flows | flows des utilisateurs et date de leur dernière exécution |
| NATS JetStream | flows, auth, providers | streams et KV ci-dessus |

## Production

En production, chaque service est un Deployment Kubernetes (k3s) derrière
Traefik et Cloudflare. Voir [Déploiement](Deploiement.md).
