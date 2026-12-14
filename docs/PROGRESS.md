# Project tracker

**Last updated** 2026-12-14

GitHub and local environment setup are complete. Phase 1.1 passed local verification and awaits review. Full implementation phases completed so far are 0/8.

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

Review the [ERD and constraints](DATABASE.md), [contracts](API.md) and UI scope before the next implementation step. Resolve case transitions, SLA rules, metric windows and policy rollback semantics. Authentication, RBAC, migrations and dependency integrations remain pending.

## Blockers

- Verify AWS credit eligibility.
- Verify model access.
- Verify Pinecone and Retool free limits.

These checks apply to later phases. Deployment is pending.
