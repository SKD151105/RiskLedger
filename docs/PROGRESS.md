# Project tracker

**Last updated** 2026-12-14

GitHub and local environment setup are complete. Phase 1.1 was independently reviewed and approved. Phase 1.2 passed local verification and awaits independent review. Full implementation phases completed so far are 0/8.

## Phases

| Phase | Estimate | Status | Exit criterion |
|---|---:|---|---|
| 0. Requirements/design | 3h | In progress | Approve schema, API, and UI scope |
| 1. Foundation | 5h | In progress | Auth, RBAC, and migrations tested |
| 2. Risk/data pipeline | 5h | Pending | Synthetic CSV imported and rules evaluated |
| 3. Bulk controls | 7h | Pending | Approval, retries, audit, and partial failures tested |
| 4. UI/cache | 10–14h | Pending | Dashboard and cache benchmark |
| 5. S3 | 3h | Pending | Authorized upload/download and validation |
| 6. RAG | 15–24h | Pending | Versioned hybrid retrieval, domain context, citations, abstention, and labeled evaluation |
| 7. Tests/benchmarks | 4h | Pending | Failure tests and measured results |
| 8. Deployment/docs | 4h | Pending | HTTPS demo and reproducible setup |

## Estimate and decisions

Updated estimate: 56–69h. React/Tailwind is approved; the product was renamed RiskLedger.

## Phase 1.1 verification

On Windows with Node.js 22.18.0 and npm 11.7.0, the Express HTTP foundation passed `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` (8/8) and `npm run build` in apps/api. A compiled production-mode smoke check returned live 200 and ready 503 with database and Redis pending. Emitting SIGTERM in process exercised the close handler successfully.

The subsequent CORS fix (`f2d41ab`) validates the original HTTP(S) origin string without normalizing it first. It added default localhost and comma-separated origin regressions. Reverified the approved baseline with `npm test` (10/10) before Phase 1.2.

## Phase 1.2 verification

On Windows with Node.js 22.18.0, npm 11.7.0 and Docker Desktop, ran the following checks.

- In `apps/api`, `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` passed. `npm test` passed 24/24 including all previous scenarios with the readiness expectation updated. `npm run test:integration` passed 1/1 against real services and verified cleanup.
- From the repository root, `docker compose config --quiet`, `docker compose up -d --wait` and `docker compose ps` verified the local stack. Windows denied Docker's bind to 5432, so this machine uses `POSTGRES_PORT=15432` in the ignored root environment file. Both Redis instances use the default host ports.
- Verified authenticated PostgreSQL `SELECT 1` in riskledger, SCRAM-only rules and passwordless login rejection. Verified both Redis PING responses and inspected memory, eviction, AOF, fsync and snapshot settings with CONFIG GET.
- Ran the compiled API in production mode and stopped each Compose service individually. Liveness stayed at 200. Readiness returned 503 for database or queue loss and 200 degraded for cache loss. Twenty concurrent readiness requests per outage matched the expected response. Each restored service returned the API to 200 ready. Exercised repeated SIGTERM and SIGINT handling in process.

See [startup and shutdown](../README.md), [health contracts](API.md) and [failure behavior](ARCHITECTURE.md). The cache fallback and transactional outbox are future work.

## Pending Phase 1.3 design review

Separate `risk_rules` and `risk_rule_versions`, add `risk_findings`, and link investigations to multiple assessments with `case_assessments`. Review the [ERD and constraints](DATABASE.md) before migrations. Case transitions, SLA rules, metric windows and policy rollback semantics remain open.

## Blockers

- Verify AWS credit eligibility.
- Verify model access.
- Verify Pinecone and Retool free limits.

These checks apply to later phases. Deployment is pending.
