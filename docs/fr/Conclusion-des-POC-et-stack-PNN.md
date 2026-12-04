**Français** · [English](../en/POC-Conclusion-and-Stack-PNN.md)

> Page historique : la conclusion des POC de 2023 et le choix de la stack,
> tels qu'écrits à l'époque. Elle réunit les pages « POC: Conclusion & Stack
> PNN » et « PNN Stack » de l'ancien wiki ; l'épilogue en bas de page dit ce
> que la stack est devenue.

**Comparaison : Stack "PostgreSQL, Nest.js, Nuxt.js" vs. Stacks "MERN" et "MEVN"**

**Stack "PostgreSQL, Nest.js, Nuxt.js" :**

**Avantages :**

1. **Gestion Robuste de la Base de Données :** PostgreSQL est une base de données relationnelle puissante, reconnue pour sa conformité ACID et son support des requêtes complexes. Elle offre un haut niveau d'intégrité et de fiabilité des données.

2. **Scalabilité et Performances :** La capacité de PostgreSQL à gérer de grands ensembles de données et des transactions complexes en fait un choix privilégié pour les applications à forte demande de performances.

3. **Architecture Backend Solide avec Nest.js :** Nest.js, un framework Node.js, propose une architecture robuste qui encourage les bonnes pratiques et la modularité dans le développement back-end. Il offre une structure bien définie pour la gestion des requêtes HTTP.

4. **Rendu SSR et Expérience Utilisateur Améliorée avec Nuxt.js :** Nuxt.js facilite le rendu côté serveur (SSR) et offre une expérience utilisateur rapide et fluide grâce à son prérendu côté serveur et sa gestion efficace des routes.

**Stacks "MERN" et "MEVN" :**

**Avantages :**

1. **MongoDB et Express.js (pour MEVN) :** Offrent une approche flexible et efficace pour la gestion des bases de données, idéale pour les applications modernes.

2. **React.js (pour MERN) et Vue.js (pour MEVN) :** Proposent des bibliothèques front réactives et performantes pour la création d'interfaces utilisateur interactives.

**Pourquoi "PostgreSQL, Nest.js, Nuxt.js" pourrait être préférable :**

1. **Conformité ACID de PostgreSQL :** Pour les applications nécessitant une intégrité et une fiabilité de données maximales, PostgreSQL offre une solution de base de données robuste.

2. **Structure Modulaire et Bonnes Pratiques avec Nest.js :** Nest.js encourage une architecture propre et modulaire, favorisant le développement maintenable et évolutif.

3. **Expérience Utilisateur Améliorée grâce à Nuxt.js :** Le prérendu côté serveur et la gestion des routes de Nuxt.js permettent une expérience utilisateur fluide et rapide.

En conclusion, le stack "PostgreSQL, Nest.js, Nuxt.js" pourrait être préférable en raison de la gestion de base de données robuste de PostgreSQL, de l'architecture backend solide avec Nest.js et de l'expérience utilisateur améliorée grâce à Nuxt.js. Cependant, le choix du stack dépendra des besoins spécifiques de chaque projet et des préférences de l'équipe de développement.

**Ajout de la page « PNN Stack » :** cette page reprenait les quatre avantages
de la stack PNN ci-dessus et en ajoutait un cinquième :

5. **Accessibilité** : Utilisation d'outils tels que Lighthouse et ESLint afin de rapidement identifier et ajouter les différentes solutions d'accessibilité pour les personnes en situation de handicap.

## Épilogue (2026)

Le choix de 2023 a tenu, en évoluant :

| 2023 | 2026 |
| --- | --- |
| PostgreSQL | toujours là, pour l'auth et les comptes liés (une instance, deux bases) |
| Nest.js | NestJS 12 en modules ES, un microservice par domaine |
| Nuxt.js, rendu côté serveur | Nuxt 4, site **pré-rendu** servi par nginx, et embarqué dans l'application mobile |
| — | **MongoDB**, venu des stacks MERN et MEVN, stocke les flows depuis le début du projet |
| — | **NATS** et JetStream relient les services (voir [Architecture du projet](Architecture-du-projet.md)) |

La stack réelle est donc « PNN + MongoDB + NATS ». Les points faibles prêtés
à MongoDB (courbe d'apprentissage) se sont peu fait sentir : il ne stocke
qu'un type de document, le flow, dont la forme varie d'une étape à l'autre.
