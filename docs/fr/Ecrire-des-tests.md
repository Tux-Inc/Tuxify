**Français** · [English](../en/Writing-tests.md)

# Écrire des tests

Les tests ne demandent ni `.env` ni Docker : l'auth utilise une base SQLite
en mémoire et génère ses propres clés
([`backend/auth/test/setup-env.ts`](../../backend/auth/test/setup-env.ts)),
et les services parlent à de faux clients NATS.

```bash
pnpm build      # les services importent @tuxify/common compilé
pnpm test       # tests unitaires de common, api-client et chaque service
pnpm test:e2e   # tests HTTP de la gateway et de l'auth
pnpm typecheck  # vérification de types, tests compris
pnpm --filter @tuxify/flows test          # un seul service
pnpm --filter @tuxify/flows test:watch    # en continu
```

## Outils

| Paquet | Outil | Fichiers |
| --- | --- | --- |
| `common`, `api-client` | `node:test` (Node 24), compilé par `tsc` | `src/**/*.test.ts` |
| services `backend/*` | Vitest, compilé par SWC | `src/**/*.spec.ts`, `test/*.e2e-spec.ts` |

La configuration Vitest commune est dans
[`vitest.shared.mts`](../../vitest.shared.mts). SWC est nécessaire parce
que l'injection de dépendances de NestJS lit les métadonnées des décorateurs,
qu'esbuild (le compilateur par défaut de Vite) n'émet pas. Chaque fichier
tourne dans son propre processus (`pool: "forks"`).

## Un test de service

Le module NestJS est monté avec `@nestjs/testing`, le client NATS remplacé par
un double qui renvoie des observables :

```ts
import { Test } from "@nestjs/testing";
import { of, throwError } from "rxjs";

const natsClient = { send: vi.fn(), emit: vi.fn() };

beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [FlowRunner, { provide: "NATS_CLIENT", useValue: natsClient }, …],
    }).compile();
    runner = moduleRef.get(FlowRunner);
});

it("passe à l'étape suivante avec la sortie de la réaction", async () => {
    natsClient.send.mockReturnValue(of({ issue_number: 42 }));
    const next = await runner.runStep(run);
    expect(next?.results["r1"]).toEqual({ issue_number: 42 });
});

it("rejoue l'étape quand la réaction échoue", async () => {
    natsClient.send.mockReturnValue(throwError(() => new Error("timeout")));
    await expect(runner.runStep(run)).rejects.toThrow();
});
```

Exemples dans le dépôt :

- [`backend/flows/src/runs/tests/flow-runs.spec.ts`](../../backend/flows/src/runs/tests/flow-runs.spec.ts) :
  exécution, nouvelles tentatives, abandon ;
- [`backend/gateway/test/security.e2e-spec.ts`](../../backend/gateway/test/security.e2e-spec.ts) :
  requêtes HTTP sur la gateway (jetons, validation, webhooks) ;
- [`backend/auth/test/app.e2e-spec.ts`](../../backend/auth/test/app.e2e-spec.ts) :
  parcours complet de l'auth (inscription, connexion, rafraîchissement).

## Ce qu'on teste

- **Toute règle de sécurité** : un sujet NATS non déclaré refusé, un état OAuth
  expiré refusé, un jeton révoqué refusé.
- **Les contrats** : un schéma Zod accepte le bon corps et refuse le mauvais,
  avec un message clair.
- **Les erreurs** : ce qui arrive quand NATS, la base ou le fournisseur
  répond mal.
- Un correctif arrive avec le test qui aurait détecté le bug.

## Vérifier dans la pile complète

Les tests unitaires ne remplacent pas un passage dans la vraie pile, surtout
pour NATS, JetStream et les bases :

```bash
docker compose up -d
curl -s localhost:3000/health          # chaque service "up"
docker compose logs -f api_flows
```

Pour le site, une vérification à la main dans le navigateur (thème clair et
sombre, mobile) reste nécessaire après un changement visible ; il n'y a pas
encore de tests automatisés du frontend.

## En CI

Chaque pull request lance, dans `.github/workflows/ci.yaml` : formatage,
lint, build, vérification de types, tests unitaires, client d'API à jour,
tests HTTP, génération du site, build Android de debug et vérification des
liens de cette documentation.
