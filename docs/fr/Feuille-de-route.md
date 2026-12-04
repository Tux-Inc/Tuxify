**Français** · [English](../en/Roadmap.md)

# Feuille de route

La feuille de route du projet rendu en 2023 est conservée dans
[Feuille de route 2023](Feuille-de-route-2023.md).

## Fait : modernisation (fin 2026)

- **Sécurité** : jetons hors des URL, cookie de rafraîchissement `httpOnly`,
  état OAuth signé, jetons des fournisseurs chiffrés, sujets NATS limités à ce
  que déclarent les manifestes, webhooks authentifiés, NATS avec jeton.
- **Socle** : monorepo pnpm, Node 24, TypeScript 6, NestJS 12 en modules ES,
  MikroORM 7, Vitest, ESLint et Prettier communs, CI sur chaque pull request.
- **Plateforme** : exécution durable des flows (NATS JetStream), KV NATS à la
  place de Redis, catalogue des fournisseurs déclaratif, contrats Zod,
  OpenAPI et client typé, journaux JSON corrélés, OpenTelemetry.
- **Frontend** : Nuxt 4, Nuxt UI 4, Tailwind CSS 4, site pré-rendu,
  application Capacitor 9 (Android, iOS) qui fonctionne hors ligne.
- **Production** : Kubernetes (k3s) derrière Cloudflare, déploiement continu
  depuis `main`, sauvegardes, nouveaux domaines `tuxify.tux-inc.com` et
  `tuxify.tux-inc.fr`.
- **Stores** : connexion par le navigateur du système (PKCE), Sign in with
  Apple, liens d'application, pipeline de bêta vers Google Play et TestFlight.
- **Documentation** : ce wiki, bilingue, tenu dans le dépôt.

## En cours

- Première release de la version modernisée (`develop` → `main`) et premier
  déploiement.
- Bêta restreinte sur Google Play et TestFlight, puis publication.

## Idées

| Idée | Où |
| --- | --- |
| Brancher le déclencheur GitHub « Issue created » (déclaré dans le manifeste, sans implémentation) | service github |
| Utiliser le client d'API typé dans le frontend à la place des types écrits à la main | frontend, `@tuxify/api-client` |
| Lint, formatage et tests automatisés du frontend | frontend |
| Rotation des jetons de rafraîchissement | auth |
| Choisir le backend de télémétrie de production | exploitation |
| Nouveaux fournisseurs (voir [Ajouter un nouveau fournisseur](Ajouter-un-nouveau-fournisseur.md)) | backend |

Une idée devient une issue GitHub quand quelqu'un s'en charge.
