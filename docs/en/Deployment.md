[Français](../fr/Deploiement.md) · **English**

# Deployment

Tuxify runs on a k3s cluster (Traefik) behind Cloudflare. Every push to
`main` runs the checks, builds the 9 images and deploys them by commit SHA.

```
Cloudflare (proxy, TLS)
   │  https://tuxify.tux-inc.com
   ▼
Traefik (k3s) ── tuxify.tux-inc.fr, www.* ──► 301 to tuxify.tux-inc.com
   ├─ /api/auth/*, /api/users/*  ─► auth     (Fastify)        ─┐
   ├─ /api/*                     ─► gateway  (prefix removed) ─┤ NATS (token)
   └─ /*                         ─► web      (static site, nginx)
                                                               │
   providers · flows · mailer · google · github · microsoft
   Postgres (tuxify + providers) · MongoDB (flows) · NATS JetStream (auth KV, flow runs)
```

Namespace `tuxify-prod`, one replica per service (the Microsoft service
renews its Graph subscriptions with an in-process cron).

## Files

| File | Role |
| --- | --- |
| `k8s/cluster/namespace.yaml` | namespace `tuxify-prod` (admin, once) |
| `k8s/cluster/traefik-config.yaml` | Traefik behind Cloudflare: real client IP, trusted Cloudflare ranges (admin, once, **cluster-wide**) |
| `k8s/rbac/deployer.yaml` | account `github-deployer`, rights only in `tuxify-prod`, no delete, no exec (admin, once) |
| `k8s/rbac/make-kubeconfig.sh` | prints the `KUBE_CONFIG` secret |
| `k8s/production/kustomization.yaml` | everything the workflow applies (`kubectl apply -k`) |
| `k8s/production/constants.yaml` | settings that belong to the code (internal hosts, ports, database names, token lifetimes) |
| `k8s/production/secret.example.yaml` | shape of the ConfigMap and Secrets created by the workflow |
| `k8s/production/<component>/` | gateway, auth, providers, flows, mailer, google, github, microsoft, web, postgres, mongo, nats (JetStream on a 1 Gi volume), ingress, backup |
| `.github/workflows/ci.yaml` | checks of every pull request (lint, build, tests, site) |
| `.github/workflows/build.yaml` | on `main`: checks, then the 9 images to GHCR (`latest` + SHA) |
| `.github/workflows/deploy.yaml` | after the build: settings, secrets, `apply -k`, rollouts, smoke tests |

## One-time setup

### 1. Cloudflare

For each zone (`tux-inc.com`, `tux-inc.fr`):

1. DNS records, **proxied**, to the server: `tuxify` and `www.tuxify`.
2. SSL/TLS mode **Full (strict)** for these hosts (zone setting, or a
   configuration rule per hostname if other sites of the zone need another
   mode).
3. An **Origin certificate** (SSL/TLS → Origin Server) for
   `tuxify.tux-inc.<zone>` and `*.tuxify.tux-inc.<zone>`. Keep the
   certificate and the key for step 3 below.

⚠️ `www.tuxify.tux-inc.com` and `www.tuxify.tux-inc.fr` are two levels under
the zone: Cloudflare's free Universal SSL certificate (`*.tux-inc.com`) does
not cover them, so browsers get a certificate error before the redirect.
Either enable **Advanced Certificate Manager** (paid) for them, or do not
create the `www.tuxify` records.

Firewall the server's ports 80/443 to [Cloudflare's ranges](https://www.cloudflare.com/ips/),
so nobody bypasses Cloudflare.

### 2. Cluster (admin kubeconfig)

```bash
kubectl apply -f k8s/cluster/namespace.yaml
# cluster-wide: compare with the existing one if other apps are behind Cloudflare
kubectl apply -f k8s/cluster/traefik-config.yaml
kubectl apply -f k8s/rbac/deployer.yaml
```

Check: `kubectl -n tuxify-prod get sa github-deployer`.

### 3. TLS certificates (Cloudflare Origin, one per zone)

```bash
kubectl -n tuxify-prod create secret tls tuxify-tls-com --cert=origin-com.pem --key=origin-com.key
kubectl -n tuxify-prod create secret tls tuxify-tls-fr  --cert=origin-fr.pem  --key=origin-fr.key
```

The deploy workflow stops with an explicit error if one is missing.

### 4. GitHub

Environment **`production`** (Settings → Environments), optionally with
required reviewers.

```bash
./k8s/rbac/make-kubeconfig.sh https://<api-server>:6443 | gh secret set KUBE_CONFIG --env production
```

**Secrets** (environment `production`):

| Secret | Used by | Required | How to generate |
| --- | --- | --- | --- |
| `KUBE_CONFIG` | workflow | yes | `k8s/rbac/make-kubeconfig.sh` |
| `GHCR_PULL_TOKEN` (+ `GHCR_PULL_USER`) | workflow | if the packages are private | classic PAT, `read:packages` only |
| `NATS_TOKEN` | every service, NATS | yes | `openssl rand -hex 32` |
| `OTEL_EXPORTER_OTLP_HEADERS` | every service | if the telemetry backend needs a token | e.g. `Authorization=Basic <base64>` (given by the backend) |
| `POSTGRES_PASSWORD` | Postgres, auth | yes | `openssl rand -hex 24` |
| `NESTSV_PROVIDERS_POSTGRES_PASSWORD` | Postgres, providers | yes | `openssl rand -hex 24` |
| `NESTSV_FLOWS_MONGO_PASSWORD` | MongoDB, flows | yes | `openssl rand -hex 24` |
| `COOKIE_SECRET`, `JWT_REFRESH_SECRET`, `JWT_CONFIRMATION_SECRET`, `JWT_RESET_PASSWORD_SECRET` | auth | yes | `openssl rand -hex 32` each |
| `JWT_ACCESS_PRIVATE_KEY`, `JWT_ACCESS_PUBLIC_KEY` | auth | yes | `openssl genrsa -out private.pem 2048 && openssl rsa -in private.pem -pubout -out public.pem`, then `base64 < private.pem \| tr -d '\n'` (and the same for `public.pem`); delete the files afterwards |
| `PROVIDER_STATE_SECRET` | gateway | yes | `openssl rand -hex 32` |
| `TOKENS_ENCRYPTION_KEY` | providers | yes | `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | auth, google | for Google | Google Cloud console |
| `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` | auth, microsoft | for Microsoft | Microsoft Entra |
| `GH_CLIENT_ID`, `GH_CLIENT_SECRET` | auth, github | for GitHub | GitHub OAuth app |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | auth | for Sign in with Apple (required on the App Store) | Apple Developer: Services ID, Team ID, Sign in with Apple key (`.p8`, in one line with `\n`) |
| `GMAIL_PUSH_TOKEN` | gateway | for the Gmail trigger | `openssl rand -hex 32` |
| `MICROSOFT_WEBHOOK_SECRET` | gateway, microsoft | for the Microsoft triggers | `openssl rand -hex 32` |
| `NESTSV_MAILER_SMTP_PASSWORD` | mailer | for the account emails | SMTP provider |

Each service only receives its own secrets (one Kubernetes Secret per
component). Optional secrets left empty keep their feature off.

**Variables** (repository, so the build can read `PUBLIC_SITE_URL` too):

| Variable | Required | Value |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | yes | `https://tuxify.tux-inc.com` (also used for the API URLs built into the site, the OAuth callbacks and the smoke tests) |
| `NESTSV_MAILER_FROM` | for emails | `noreply@tuxify.tux-inc.com` |
| `NESTSV_MAILER_SMTP_HOST`, `NESTSV_MAILER_SMTP_PORT`, `NESTSV_MAILER_SMTP_USER` | for emails | SMTP provider |
| `GMAIL_PUBSUB_TOPIC` | for the Gmail trigger | `projects/<project>/topics/<topic>` |
| `CORS_ORIGINS` | no | default: `PUBLIC_SITE_URL` |
| `APP_ID`, `APPLE_TEAM_ID`, `ANDROID_CERT_SHA256` | for the mobile app | App Links / Universal Links files of the site (`/.well-known`, see `frontend/README.md`, Mobile) |
| `LOG_LEVEL` | no | `info` (default), `debug`... |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | no | OTLP/HTTP endpoint of a telemetry backend (traces, metrics); empty: OpenTelemetry off |
| `NESTSV_AUTH_THROTTLE_TTL`, `NESTSV_AUTH_THROTTLE_LIMIT` | no | rate limit of the auth routes (default 20 requests / 60 s) |
| `IMAGE_PLATFORMS` | no | `linux/amd64` (default); `linux/amd64,linux/arm64` for ARM nodes |

### 5. OAuth consoles and webhooks

| Where | Value |
| --- | --- |
| Google, Microsoft, GitHub: sign-in redirect URI | `https://tuxify.tux-inc.com/api/auth/ext/<provider>/callback` |
| Google, Microsoft, GitHub: service linking redirect URI | `https://tuxify.tux-inc.com/api/providers/<provider>/callback` |
| Gmail Pub/Sub push subscription | `https://tuxify.tux-inc.com/api/providers/google/action/<scope>?token=<GMAIL_PUSH_TOKEN>` |
| Email sending domain | SPF, DKIM and DMARC records for `tuxify.tux-inc.com` |

Microsoft Graph subscriptions are created by the service with
`PUBLIC_SITE_URL/api/...` URLs.

## First deployment

Merge into `main` (or re-run the last "Build and push the images"), as
described in [Release process](Release-process.md). Then:

```bash
kubectl -n tuxify-prod get pods                 # 13 pods Running 1/1
curl -fsS https://tuxify.tux-inc.com/api/health # every service "up"
curl -sI https://tuxify.tux-inc.fr | grep -i location   # https://tuxify.tux-inc.com/
```

The databases are created on first start: Postgres with the `tuxify` and
`providers` databases and users, MongoDB with the flows user; auth and
providers apply their migrations when they start.

## Mobile beta (Google Play, TestFlight)

`.github/workflows/mobile.yaml` builds the signed apps and uploads them to the
test tracks, on a `vX.Y.Z` tag (`git tag v1.2.0 && git push origin v1.2.0`, the
version shown in the stores) or by hand (Actions → Mobile beta). The build
number is the run number of the workflow. Each job checks its secrets first
and stops with a notice when they are missing.

Secrets of the GitHub environment **`stores`**:

| Secret | Store | How to get it |
| --- | --- | --- |
| `ANDROID_UPLOAD_KEYSTORE_BASE64` | Play | `base64 -i upload.jks` of the **upload** key (`keytool -genkeypair -v -keystore upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`) |
| `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD` | Play | chosen with `keytool` |
| `PLAY_SERVICE_ACCOUNT_JSON` | Play | Google Cloud service account (JSON key), invited in the Play Console with the release permission |
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` | App Store | App Store Connect → Users and Access → Integrations: API key with the **Admin** role (Xcode cloud signing creates the distribution certificate), content of the `.p8` |

Variables: `APP_ID` (default `com.tuxinc.tuxify`), `APPLE_TEAM_ID`,
`PLAY_TRACK` (default `internal`), `PLAY_RELEASE_STATUS` (default `draft`:
roll out from the Play Console), `TESTFLIGHT_GROUPS` (external tester groups,
comma separated; empty: internal testers only). The lanes are in
`frontend/fastlane/Fastfile` (fastlane 2.242).

First upload: Google Play only accepts uploads through its API once the app
exists in the Play Console with one bundle uploaded by hand (the AAB is kept
as an artifact of the run); App Store Connect needs the app created with its
bundle id.

## Operations

```bash
kubectl -n tuxify-prod get pods,ingressroutes,cronjobs
kubectl -n tuxify-prod logs -l app.kubernetes.io/component=auth -f      # JSON, one line per event
kubectl -n tuxify-prod logs -l app.kubernetes.io/component=gateway --since=1h | grep '"requestId":"<id>"'
kubectl -n tuxify-prod rollout history deploy/tuxify-gateway
kubectl -n tuxify-prod rollout undo deploy/tuxify-gateway
kubectl -n tuxify-prod create job --from=cronjob/tuxify-backup-postgres backup-now
kubectl -n tuxify-prod create job --from=cronjob/tuxify-backup-mongo backup-mongo-now
```

Every response of the API carries an `X-Request-Id`; the same id is in the
log lines of every service that handled the request.

**Rollback**: `rollout undo` per Deployment, or re-run the deploy workflow of
an earlier commit (Actions → Deploy to Kubernetes → Re-run), which applies
the images of that commit.

### Backups

Nightly dumps (`pg_dumpall` at 03:15, `mongodump` at 03:30), kept 14 days on
the PVC `tuxify-backups`, on the same disk as the databases: copy them off
the server.

```bash
# copy the dumps to this machine
kubectl -n tuxify-prod run backup-copy --rm -i --restart=Never --image=busybox:1.37 \
  --overrides='{"spec":{"volumes":[{"name":"b","persistentVolumeClaim":{"claimName":"tuxify-backups"}}],"containers":[{"name":"c","image":"busybox:1.37","command":["tar","cz","-C","/b","."],"volumeMounts":[{"name":"b","mountPath":"/b"}]}]}}' > tuxify-backups.tgz
```

Restore:

```bash
# Postgres: every database and user
gzip -dc postgres-<date>.sql.gz | kubectl -n tuxify-prod exec -i deploy/tuxify-postgres -- psql -U tuxify -d postgres
# MongoDB
kubectl -n tuxify-prod exec -i deploy/tuxify-mongo -- sh -c \
  'mongorestore --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --gzip --drop' \
  < mongo-<date>.archive.gz
```

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Deploy fails at "Connect to the cluster" | `KUBE_CONFIG` missing or expired, API server not reachable from GitHub | regenerate with `make-kubeconfig.sh`; port 6443 open to GitHub runners |
| "Secret tuxify-tls-com is missing" | one-time step 3 not done | create the TLS Secrets |
| "Secret X is required" | a required GitHub Secret is empty | set it in the `production` environment |
| Pods `ImagePullBackOff` (403) | private packages without `GHCR_PULL_TOKEN` | make the packages public, or set the token |
| A pod stays `Init:0/1` | it waits for NATS or its database | `kubectl -n tuxify-prod logs <pod> -c wait-for-nats` (or `-c wait-for-postgres` / `-c wait-for-mongo`) |
| `/api/health` answers 503 | a service is down; the body names it | `kubectl -n tuxify-prod logs deploy/tuxify-<service>` |
| A flow does not run | its step keeps failing (retried 4 times, then abandoned) | `kubectl -n tuxify-prod logs deploy/tuxify-flows \| grep -E "failed\|abandoned"`; abandoned runs are kept 7 days on the subject `runs.flows.dead` (stream `FLOW_RUNS`, see `backend/flows/README.md`) |
| Every visitor is rate-limited at once | Traefik does not see the client IP | `k8s/cluster/traefik-config.yaml` applied, `TRUST_PROXY: "1"` in the constants |
| Certificate error on `www.tuxify...` | not covered by Cloudflare's Universal SSL | Advanced Certificate Manager, or remove those DNS records |
| OAuth "redirect_uri mismatch" | console not updated for the new domain | step 5 |
