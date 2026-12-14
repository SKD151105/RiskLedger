# Project tracker

**Last updated:** 2026-12-13  
**Status:** Planning only  
**Implementation:** 0/8 phases complete

## Phases

| Phase | Estimate | Status | Exit criterion |
|---|---:|---|---|
| 0. Requirements/design | 3h | In progress | Approve schema, API, and UI scope |
| 1. Foundation | 5h | Pending | Auth, RBAC, and migrations tested |
| 2. Risk/data pipeline | 5h | Pending | Synthetic CSV imported and rules evaluated |
| 3. Bulk controls | 7h | Pending | Approval, retries, audit, and partial failures tested |
| 4. UI/cache | 10–14h | Pending | Dashboard and cache benchmark |
| 5. S3 | 3h | Pending | Authorized upload/download and validation |
| 6. RAG | 15–24h | Pending | Versioned hybrid retrieval, domain context, citations, abstention, and labeled evaluation |
| 7. Tests/benchmarks | 4h | Pending | Failure tests and measured results |
| 8. Deployment/docs | 4h | Pending | HTTPS demo and reproducible setup |

## Estimate and decisions

Updated estimate: 56–69h. React/Tailwind is approved; the product was renamed RiskLedger.

## Next steps

Design the schema and contracts. The kickoff established the domain and scope; detailed ERD/API approval and implementation are pending. Initialize the Git repository and scaffold the foundation only after reviewing the design.

## Blockers

- Verify AWS credit eligibility.
- Verify model access.
- Verify Pinecone and Retool free limits.

No repository or deployment yet.
