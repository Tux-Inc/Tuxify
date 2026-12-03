**Français** · [English](../en/Deployment.md)

# Déploiement

Tuxify tourne sur un cluster k3s (Traefik) derrière Cloudflare. Chaque push
sur `main` lance les vérifications, construit les 9 images et les déploie par
SHA de commit.

```
Cloudflare (proxy, TLS)
   │  https://tuxify.tux-inc.com
   ▼
Traefik (k3s) ── tuxify.tux-inc.fr, www.* ──► 301 vers tuxify.tux-inc.com
   ├─ /api/auth/*, /api/users/*  ─► auth     (Fastify)          ─┐
   ├─ /api/*                     ─► gateway  (préfixe retiré)   ─┤ NATS (jeton)
   └─ /*                         ─► web      (site statique, nginx)
                                                                 │
   providers · flows · mailer · google · github · microsoft
   Postgres (tuxify + providers) · MongoDB (flows) · NATS JetStream (KV de l'auth, exécutions des flows)
```

Namespace `tuxify-prod`, une réplique par service (le service Microsoft
renouvelle ses abonnements Graph avec un cron dans le processus).

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `k8s/cluster/namespace.yaml` | namespace `tuxify-prod` (admin, une fois) |
| `k8s/cluster/traefik-config.yaml` | Traefik derrière Cloudflare : IP réelle du client, plages Cloudflare de confiance (admin, une fois, **pour tout le cluster**) |
| `k8s/rbac/deployer.yaml` | compte `github-deployer`, droits seulement dans `tuxify-prod`, sans suppression ni exec (admin, une fois) |
| `k8s/rbac/make-kubeconfig.sh` | affiche le secret `KUBE_CONFIG` |
| `k8s/production/kustomization.yaml` | tout ce que le workflow applique (`kubectl apply -k`) |
| `k8s/production/constants.yaml` | réglages qui appartiennent au code (hôtes internes, ports, noms des bases, durées des jetons) |
| `k8s/production/secret.example.yaml` | forme de la ConfigMap et des Secrets créés par le workflow |
| `k8s/production/<composant>/` | gateway, auth, providers, flows, mailer, google, github, microsoft, web, postgres, mongo, nats (JetStream sur un volume de 1 Gi), ingress, backup |
| `.github/workflows/ci.yaml` | vérifications de chaque pull request (lint, build, tests, site) |
| `.github/workflows/build.yaml` | sur `main` : vérifications, puis les 9 images vers GHCR (`latest` + SHA) |
| `.github/workflows/deploy.yaml` | après le build : réglages, secrets, `apply -k`, rollouts, tests de fumée |

## Mise en place (une fois)

### 1. Cloudflare

Pour chaque zone (`tux-inc.com`, `tux-inc.fr`) :

1. Enregistrements DNS, **proxifiés**, vers le serveur : `tuxify` et
   `www.tuxify`.
2. Mode SSL/TLS **Full (strict)** pour ces hôtes (réglage de la zone, ou une
   règle de configuration par nom d'hôte si d'autres sites de la zone ont
   besoin d'un autre mode).
3. Un **certificat Origin** (SSL/TLS → Origin Server) pour
   `tuxify.tux-inc.<zone>` et `*.tuxify.tux-inc.<zone>`. Garder le certificat
   et la clé pour l'étape 3 ci-dessous.

⚠️ `www.tuxify.tux-inc.com` et `www.tuxify.tux-inc.fr` sont deux niveaux sous
la zone : le certificat gratuit Universal SSL de Cloudflare
(`*.tux-inc.com`) ne les couvre pas, et les navigateurs affichent une erreur
de certificat avant la redirection. Soit activer **Advanced Certificate
Manager** (payant) pour eux, soit ne pas créer les enregistrements
`www.tuxify`.

Filtrer les ports 80/443 du serveur sur les
[plages de Cloudflare](https://www.cloudflare.com/ips/), pour que personne ne
contourne Cloudflare.

### 2. Cluster (kubeconfig admin)

```bash
kubectl apply -f k8s/cluster/namespace.yaml
# pour tout le cluster : comparer avec l'existant si d'autres applications sont derrière Cloudflare
kubectl apply -f k8s/cluster/traefik-config.yaml
kubectl apply -f k8s/rbac/deployer.yaml
```

Vérification : `kubectl -n tuxify-prod get sa github-deployer`.

### 3. Certificats TLS (Cloudflare Origin, un par zone)

```bash
kubectl -n tuxify-prod create secret tls tuxify-tls-com --cert=origin-com.pem --key=origin-com.key
kubectl -n tuxify-prod create secret tls tuxify-tls-fr  --cert=origin-fr.pem  --key=origin-fr.key
```

Le workflow de déploiement s'arrête avec une erreur explicite s'il en manque
un.

### 4. GitHub

Environnement **`production`** (Settings → Environments), éventuellement avec
des relecteurs obligatoires.

```bash
./k8s/rbac/make-kubeconfig.sh https://<serveur-api>:6443 | gh secret set KUBE_CONFIG --env production
```

**Secrets** (environnement `production`) :

| Secret | Utilisé par | Obligatoire | Comment le générer |
| --- | --- | --- | --- |
| `KUBE_CONFIG` | workflow | oui | `k8s/rbac/make-kubeconfig.sh` |
| `GHCR_PULL_TOKEN` (+ `GHCR_PULL_USER`) | workflow | si les paquets sont privés | PAT classique, `read:packages` seulement |
| `NATS_TOKEN` | chaque service, NATS | oui | `openssl rand -hex 32` |
| `OTEL_EXPORTER_OTLP_HEADERS` | chaque service | si le backend de télémétrie demande un jeton | par exemple `Authorization=Basic <base64>` (donné par le backend) |
| `POSTGRES_PASSWORD` | Postgres, auth | oui | `openssl rand -hex 24` |
| `NESTSV_PROVIDERS_POSTGRES_PASSWORD` | Postgres, providers | oui | `openssl rand -hex 24` |
| `NESTSV_FLOWS_MONGO_PASSWORD` | MongoDB, flows | oui | `openssl rand -hex 24` |
| `COOKIE_SECRET`, `JWT_REFRESH_SECRET`, `JWT_CONFIRMATION_SECRET`, `JWT_RESET_PASSWORD_SECRET` | auth | oui | `openssl rand -hex 32` chacun |
| `JWT_ACCESS_PRIVATE_KEY`, `JWT_ACCESS_PUBLIC_KEY` | auth | oui | `openssl genrsa -out private.pem 2048 && openssl rsa -in private.pem -pubout -out public.pem`, puis `base64 < private.pem \| tr -d '\n'` (et pareil pour `public.pem`) ; supprimer les fichiers ensuite |
| `PROVIDER_STATE_SECRET` | gateway | oui | `openssl rand -hex 32` |
| `TOKENS_ENCRYPTION_KEY` | providers | oui | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | auth, google | pour Google | console Google Cloud |
| `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | auth, microsoft | pour Microsoft | Microsoft Entra |
| `GH_CLIENT_ID`, `GH_CLIENT_SECRET` | auth, github | pour GitHub | application OAuth GitHub |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | auth | pour Sign in with Apple (obligatoire sur l'App Store) | Apple Developer : Services ID, Team ID, clé Sign in with Apple (`.p8`, sur une ligne avec `\n`) |
| `GMAIL_PUSH_TOKEN` | gateway | pour le déclencheur Gmail | `openssl rand -hex 32` |
| `MICROSOFT_WEBHOOK_SECRET` | gateway, microsoft | pour les déclencheurs Microsoft | `openssl rand -hex 32` |
| `NESTSV_MAILER_SMTP_PASSWORD` | mailer | pour les e-mails du compte | fournisseur SMTP |

Chaque service ne reçoit que ses propres secrets (un Secret Kubernetes par
composant). Les secrets facultatifs laissés vides gardent leur fonctionnalité
désactivée.

**Variables** (du dépôt, pour que le build lise aussi `PUBLIC_SITE_URL`) :

| Variable | Obligatoire | Valeur |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | oui | `https://tuxify.tux-inc.com` (sert aussi aux URL de l'API intégrées au site, aux retours OAuth et aux tests de fumée) |
| `NESTSV_MAILER_FROM` | pour les e-mails | `noreply@tuxify.tux-inc.com` |
| `NESTSV_MAILER_SMTP_HOST`, `NESTSV_MAILER_SMTP_PORT`, `NESTSV_MAILER_SMTP_USER` | pour les e-mails | fournisseur SMTP |
| `GMAIL_PUBSUB_TOPIC` | pour le déclencheur Gmail | `projects/<projet>/topics/<sujet>` |
| `CORS_ORIGINS` | non | par défaut : `PUBLIC_SITE_URL` |
| `APP_ID`, `APPLE_TEAM_ID`, `ANDROID_CERT_SHA256` | pour l'application mobile | fichiers App Links / Universal Links du site (`/.well-known`, voir [Application mobile](Application-mobile.md#liens-dapplication)) |
| `LOG_LEVEL` | non | `info` (par défaut), `debug`… |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | non | point d'entrée OTLP/HTTP d'un backend de télémétrie (traces, métriques) ; vide : OpenTelemetry désactivé |
| `NESTSV_AUTH_THROTTLE_TTL`, `NESTSV_AUTH_THROTTLE_LIMIT` | non | limitation de débit des routes de l'auth (par défaut 20 requêtes / 60 s) |
| `IMAGE_PLATFORMS` | non | `linux/amd64` (par défaut) ; `linux/amd64,linux/arm64` pour des nœuds ARM |

### 5. Consoles OAuth et webhooks

| Où | Valeur |
| --- | --- |
| Google, Microsoft, GitHub : URI de redirection de la connexion | `https://tuxify.tux-inc.com/api/auth/ext/<fournisseur>/callback` |
| Google, Microsoft, GitHub : URI de redirection de la liaison de compte | `https://tuxify.tux-inc.com/api/providers/<fournisseur>/callback` |
| Abonnement push Pub/Sub de Gmail | `https://tuxify.tux-inc.com/api/providers/google/action/<scope>?token=<GMAIL_PUSH_TOKEN>` |
| Domaine d'envoi des e-mails | enregistrements SPF, DKIM et DMARC pour `tuxify.tux-inc.com` |

Les abonnements Microsoft Graph sont créés par le service avec des URL
`PUBLIC_SITE_URL/api/...`.

## Premier déploiement

Fusionner dans `main` (ou relancer le dernier « Build and push the images »),
comme décrit dans [Processus de release](Processus-de-release.md). Puis :

```bash
kubectl -n tuxify-prod get pods                 # 13 pods Running 1/1
curl -fsS https://tuxify.tux-inc.com/api/health # chaque service "up"
curl -sI https://tuxify.tux-inc.fr | grep -i location   # https://tuxify.tux-inc.com/
```

Les bases sont créées au premier démarrage : Postgres avec les bases et les
utilisateurs `tuxify` et `providers`, MongoDB avec l'utilisateur des flows ;
l'auth et providers appliquent leurs migrations au démarrage.

## Bêta mobile (Google Play, TestFlight)

`.github/workflows/mobile.yaml` construit les applications signées et les
envoie sur les pistes de test, sur un tag `vX.Y.Z`
(`git tag v1.2.0 && git push origin v1.2.0`, la version affichée dans les
stores) ou à la main (Actions → Mobile beta). Le numéro de build est le
numéro du run du workflow. Chaque job vérifie d'abord ses secrets et s'arrête
avec une notice s'ils manquent.

Secrets de l'environnement GitHub **`stores`** :

| Secret | Store | Comment l'obtenir |
| --- | --- | --- |
| `ANDROID_UPLOAD_KEYSTORE_BASE64` | Play | `base64 -i upload.jks` de la clé d'**upload** (`keytool -genkeypair -v -keystore upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`) |
| `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD` | Play | choisis avec `keytool` |
| `PLAY_SERVICE_ACCOUNT_JSON` | Play | compte de service Google Cloud (clé JSON), invité dans la Play Console avec le droit de publier |
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` | App Store | App Store Connect → Utilisateurs et accès → Intégrations : clé d'API avec le rôle **Admin** (la signature cloud de Xcode crée le certificat de distribution), contenu du `.p8` |

Variables : `APP_ID` (par défaut `com.tuxinc.tuxify`), `APPLE_TEAM_ID`,
`PLAY_TRACK` (par défaut `internal`), `PLAY_RELEASE_STATUS` (par défaut
`draft` : déploiement depuis la Play Console), `TESTFLIGHT_GROUPS` (groupes de
testeurs externes, séparés par des virgules ; vide : testeurs internes
seulement). Les lanes sont dans `frontend/fastlane/Fastfile` (fastlane 2.242).

Premier envoi : Google Play n'accepte les envois par son API qu'une fois
l'application créée dans la Play Console avec un premier bundle envoyé à la
main (l'AAB est gardé comme artefact du run) ; App Store Connect demande que
l'application soit créée avec son identifiant de bundle.

## Exploitation

```bash
kubectl -n tuxify-prod get pods,ingressroutes,cronjobs
kubectl -n tuxify-prod logs -l app.kubernetes.io/component=auth -f      # JSON, une ligne par évènement
kubectl -n tuxify-prod logs -l app.kubernetes.io/component=gateway --since=1h | grep '"requestId":"<id>"'
kubectl -n tuxify-prod rollout history deploy/tuxify-gateway
kubectl -n tuxify-prod rollout undo deploy/tuxify-gateway
kubectl -n tuxify-prod create job --from=cronjob/tuxify-backup-postgres backup-now
kubectl -n tuxify-prod create job --from=cronjob/tuxify-backup-mongo backup-mongo-now
```

Chaque réponse de l'API porte un `X-Request-Id` ; le même identifiant est
dans les lignes de journal de chaque service qui a traité la requête (voir
[Observabilité](Observabilite.md)).

**Retour arrière** : `rollout undo` par Deployment, ou relancer le workflow de
déploiement d'un commit antérieur (Actions → Deploy to Kubernetes → Re-run),
qui applique les images de ce commit.

### Sauvegardes

Exports chaque nuit (`pg_dumpall` à 03:15, `mongodump` à 03:30), gardés 14
jours sur le PVC `tuxify-backups`, sur le même disque que les bases : les
copier hors du serveur.

```bash
# copier les exports sur cette machine
kubectl -n tuxify-prod run backup-copy --rm -i --restart=Never --image=busybox:1.37 \
  --overrides='{"spec":{"volumes":[{"name":"b","persistentVolumeClaim":{"claimName":"tuxify-backups"}}],"containers":[{"name":"c","image":"busybox:1.37","command":["tar","cz","-C","/b","."],"volumeMounts":[{"name":"b","mountPath":"/b"}]}]}}' > tuxify-backups.tgz
```

Restauration :

```bash
# Postgres : toutes les bases et tous les utilisateurs
gzip -dc postgres-<date>.sql.gz | kubectl -n tuxify-prod exec -i deploy/tuxify-postgres -- psql -U tuxify -d postgres
# MongoDB
kubectl -n tuxify-prod exec -i deploy/tuxify-mongo -- sh -c \
  'mongorestore --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --gzip --drop' \
  < mongo-<date>.archive.gz
```

## Dépannage

| Symptôme | Cause | Solution |
| --- | --- | --- |
| Le déploiement échoue à « Connect to the cluster » | `KUBE_CONFIG` absent ou expiré, serveur d'API injoignable depuis GitHub | le régénérer avec `make-kubeconfig.sh` ; port 6443 ouvert aux runners GitHub |
| « Secret tuxify-tls-com is missing » | étape 3 non faite | créer les Secrets TLS |
| « Secret X is required » | un secret GitHub obligatoire est vide | le définir dans l'environnement `production` |
| Pods en `ImagePullBackOff` (403) | paquets privés sans `GHCR_PULL_TOKEN` | rendre les paquets publics, ou définir le jeton |
| Un pod reste en `Init:0/1` | il attend NATS ou sa base | `kubectl -n tuxify-prod logs <pod> -c wait-for-nats` (ou `-c wait-for-postgres` / `-c wait-for-mongo`) |
| `/api/health` répond 503 | un service est arrêté ; le corps le nomme | `kubectl -n tuxify-prod logs deploy/tuxify-<service>` |
| Un flow ne s'exécute pas | son étape échoue toujours (rejouée 4 fois, puis abandonnée) | `kubectl -n tuxify-prod logs deploy/tuxify-flows \| grep -E "failed\|abandoned"` ; les exécutions abandonnées restent 7 jours sur le sujet `runs.flows.dead` (stream `FLOW_RUNS`, voir [Moteur de flows](Moteur-de-flows.md)) |
| Tous les visiteurs sont limités en même temps | Traefik ne voit pas l'IP du client | `k8s/cluster/traefik-config.yaml` appliqué, `TRUST_PROXY: "1"` dans les constantes |
