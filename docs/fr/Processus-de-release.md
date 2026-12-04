**Français** · [English](../en/Release-process.md)

# Processus de release

Pour la mise en production, nous utilisons le déploiement continu depuis la
branche `main` : chaque fusion dans `main` est une release (voir
[Règles GitHub](Regles-GitHub.md)).

```mermaid
flowchart LR
    pr["PR develop → main"] --> main(["main"])
    main --> build["build.yaml<br/>vérifications de la CI<br/>9 images vers GHCR"]
    build --> deploy["deploy.yaml<br/>config, secrets, apply -k,<br/>rollouts, tests de fumée"]
    deploy --> prod(["tuxify.tux-inc.com"])
    main --> tag["tag vX.Y.Z"]
    tag --> mobile["mobile.yaml<br/>AAB + IPA signés"]
    mobile --> stores(["Google Play (piste interne)<br/>TestFlight"])
```

## Étapes

1. **Préparer** : `develop` contient tout ce qui part ; sa CI est verte.
2. **Ouvrir la pull request** `develop` → `main`, avec la liste des
   changements depuis la dernière release (titres des pull requests fusionnées)
   et les actions manuelles éventuelles (nouveau secret, nouvelle variable,
   migration).
3. **Fusionner** : `build.yaml` relance les vérifications de la CI, puis
   construit les 9 images et les pousse sur GHCR avec deux tags, `latest` et
   le SHA du commit.
4. **Déploiement automatique** : `deploy.yaml` se lance quand le build a
   réussi. Il crée la ConfigMap et les Secrets à partir des Variables et des
   Secrets GitHub (environnement `production`), applique `k8s/production`
   avec les images de ce SHA, attend chaque rollout, puis vérifie
   `https://tuxify.tux-inc.com/api/health` et la page d'accueil. Un seul
   déploiement à la fois.
5. **Taguer la version** sur `main` :

   ```bash
   git switch main && git pull
   git tag -a v1.1.0 -m "v1.1.0" && git push origin v1.1.0
   ```

   Le tag lance `mobile.yaml` : les applications signées partent sur la
   piste interne de Google Play et sur TestFlight, avec la version `1.1.0` et
   le numéro du run comme numéro de build.

6. **Vérifier** : `kubectl -n tuxify-prod get pods`, la page d'accueil, une
   connexion, un flow.

## Numéros de version

Versionnage sémantique, `vMAJEUR.MINEUR.CORRECTIF`, déduit des commits
(voir [Règles GitHub](Regles-GitHub.md#conventional-commits)) :

| Depuis la dernière version | Nouvelle version |
| --- | --- |
| au moins un changement cassant (`!`, `BREAKING CHANGE`) | MAJEUR |
| au moins un `feat` | MINEUR |
| seulement des `fix`, `docs`, `ci`… | CORRECTIF |

`v0.9.0` est la version rendue pour Epitech en 2023, `v1.0.0` l'état de `main`
avant la modernisation de 2026.

## Images

Toutes sur `ghcr.io/tux-inc/` :

| Image | Contenu |
| --- | --- |
| `tuxify` | le site (nginx, fichiers générés) |
| `tuxify-api-gateway` | gateway |
| `tuxify-api-auth` | auth |
| `tuxify-api-providers` | providers |
| `tuxify-api-flows` | flows |
| `tuxify-api-mailer` | mailer |
| `tuxify-api-google`, `tuxify-api-github`, `tuxify-api-microsoft` | fournisseurs |

## Revenir en arrière

- `kubectl -n tuxify-prod rollout undo deploy/tuxify-<service>`, service par
  service ;
- ou relancer le workflow de déploiement d'un commit antérieur (Actions →
  Deploy to Kubernetes → Re-run), qui applique les images de ce commit ;
- côté stores, une version de test se retire depuis la Play Console ou App
  Store Connect.

Les migrations de base ne sont pas annulées automatiquement : une release qui
en contient se prépare (sauvegarde fraîche, voir [Déploiement](Deploiement.md#sauvegardes)).

> En 2023, l'application était déployée sur Heroku à chaque push sur
> `master`, et chaque release GitHub portait l'APK de debug et l'AAB signé.
> Les releases GitHub ne portent plus de fichiers : les applications passent
> par les stores.
