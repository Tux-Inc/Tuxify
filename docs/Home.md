<p align="center">
  <img src="assets/svg/logo_tux.svg" alt="Tux Inc" width="96">
</p>

<h1 align="center">Tuxify</h1>

<p align="center">
  <a href="#français">Français</a> · <a href="#english">English</a>
</p>

## Français

Tuxify automatise des actions entre services en ligne, dans l'esprit
d'IFTTT : un **flow** part d'une **action** (un nouvel e-mail Gmail, une
nouvelle tâche Microsoft To Do…) et enchaîne des **réactions** (envoyer un
e-mail, créer un événement d'agenda, ouvrir une issue GitHub…) avec les
données des étapes précédentes.

Le projet est né en 2023 comme projet Epitech (« Area »), réalisé en cinq
semaines par l'équipe Tux Inc, puis modernisé en 2026. Il tourne sur le web
(https://tuxify.tux-inc.com) et sur Android et iOS.

### Démarrer

```bash
pnpm install
cp .env.example .env && ./backend/auth/scripts/generate-keys.sh
docker compose up -d        # http://localhost:8080
```

Le détail est dans [Démarrage](fr/Demarrage.md).

### Sommaire

| Comprendre | Contribuer | Exploiter |
| --- | --- | --- |
| [Architecture du projet](fr/Architecture-du-projet.md) | [Règles GitHub](fr/Regles-GitHub.md) | [Déploiement](fr/Deploiement.md) |
| [Moteur de flows](fr/Moteur-de-flows.md) | [Règles de code](fr/Regles-de-code.md) | [Processus de release](fr/Processus-de-release.md) |
| [API et contrats](fr/API-et-contrats.md) | [Ajouter un nouveau fournisseur](fr/Ajouter-un-nouveau-fournisseur.md) | [Observabilité](fr/Observabilite.md) |
| [Sécurité et sessions](fr/Securite-et-sessions.md) | [Écrire des tests](fr/Ecrire-des-tests.md) | [Feuille de route](fr/Feuille-de-route.md) |
| [Application mobile](fr/Application-mobile.md) | | |

**Historique (2023)** : [Revue du stack MERN](fr/Revue-du-stack-MERN.md),
[Revue du stack MEVN](fr/Revue-du-stack-MEVN.md),
[Conclusion des POC et stack PNN](fr/Conclusion-des-POC-et-stack-PNN.md),
[Feuille de route 2023](fr/Feuille-de-route-2023.md),
[Processus de développement 2023](fr/Processus-de-developpement-2023.md),
[Projets de Tux Inc](fr/Projets-de-Tux-Inc.md).

### Contributeurs

- Alexandre Kévin De Freitas Martins
- Gwenaël Hubler
- Roman Lopes
- Stéphane Fievez
- Bouna Diallo

### Licence

[MIT](../LICENSE), sauf le service d'authentification (`backend/auth`), sous
[LGPL-3.0-or-later](../backend/auth/LICENSE).

## English

Tuxify automates actions between online services, in the spirit of IFTTT: a
**flow** starts from an **action** (a new Gmail email, a new Microsoft To Do
task...) and runs **reactions** (send an email, add a calendar event, open a
GitHub issue...) with the data of the previous steps.

The project started in 2023 as an Epitech project ("Area"), built in five
weeks by the Tux Inc team, and was modernised in 2026. It runs on the web
(https://tuxify.tux-inc.com) and on Android and iOS.

### Getting started

```bash
pnpm install
cp .env.example .env && ./backend/auth/scripts/generate-keys.sh
docker compose up -d        # http://localhost:8080
```

Details in [Getting started](en/Getting-started.md).

### Contents

| Understand | Contribute | Operate |
| --- | --- | --- |
| [Project architecture](en/Project-architecture.md) | [GitHub guidelines](en/Github-guidelines.md) | [Deployment](en/Deployment.md) |
| [Flows engine](en/Flows-engine.md) | [Coding guidelines](en/Coding-guidelines.md) | [Release process](en/Release-process.md) |
| [API and contracts](en/API-and-contracts.md) | [How to add a new provider](en/How-to-add-a-new-provider.md) | [Observability](en/Observability.md) |
| [Security and sessions](en/Security-and-sessions.md) | [Writing tests](en/Writing-tests.md) | [Roadmap](en/Roadmap.md) |
| [Mobile app](en/Mobile-app.md) | | |

**History (2023)**: [MERN stack POC](en/POC-Stack-MERN.md),
[MEVN stack POC](en/POC-Stack-MEVN.md),
[POC conclusion and PNN stack](en/POC-Conclusion-and-Stack-PNN.md),
[Roadmap 2023](en/Roadmap-2023.md),
[Development process 2023](en/Development-process-2023.md),
[Related projects](en/Related-projects.md).

### Contributors

- Alexandre Kévin De Freitas Martins
- Gwenaël Hubler
- Roman Lopes
- Stéphane Fievez
- Bouna Diallo

### License

[MIT](../LICENSE), except the auth service (`backend/auth`), under the
[LGPL-3.0-or-later](../backend/auth/LICENSE).
