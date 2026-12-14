# Architecture decisions

## Accepted decisions

- EC2 only; no Lambda.
- Private S3 presigned uploads and downloads.
- Pinecone Starter.
- PostgreSQL and Prisma.
- Node.js, TypeScript and Express modular monolith with a separate BullMQ worker sharing application code.
- Separate cache and queue Redis instances isolate eviction. A transactional outbox, reconciliation and idempotent workers cover dispatch gaps and duplicate delivery.
- PostgreSQL enforces at most one active version per policy via a partial unique index. Lock the policy and verify indexing intent before publication to prevent stale jobs winning a race.
- Python ingestion.
- Bedrock Titan V2 and Nova Micro, subject to access and credit checks.
- Custom RAG.
- Docker Compose.
- No Kafka, Kubernetes, or autonomous AI actions.
- React/Tailwind as the primary UI, plus a focused Retool console.
- RiskLedger is the accepted product name (working name; no trademark or repository availability check).
- Both frontends share the same authorized backend APIs.

## Local infrastructure decisions

- Pin the PostgreSQL 17 and Redis 7.4 Alpine images by digest for repeatable local runs. Keep the API on the host for the existing watch workflow.
- Share one pg pool for connectivity checks. When selecting Prisma, verify whether its PostgreSQL adapter accepts that pool and confirm shutdown ownership before integration. Avoid redundant long-lived pools.
- Use separate ioredis clients for queue and cache connectivity. Future BullMQ workers need their own blocking and retry settings. Keep request-path timeouts short and disable offline buffering for probes.
- Require the queue and database for readiness. Losing cache affects performance, so future cache-aside operations must support PostgreSQL fallback. Keep process liveness independent of all three dependencies.

## Rationale and alternatives

Rationale: relational integrity, asynchronous bulk jobs, inexpensive managed inference, dedicated vector search, and simple deployment.

Alternatives considered: pgvector, SQS/Lambda, and local embeddings. Revisit only when there is evidence.

## Cost and service constraints

The estimate of `$0.144` per 1,000 generation queries used earlier assumed rates and token counts. It excludes all other charges and is not verified pricing.

Verify AWS credit amount, eligibility and expiry. Do not add paid external services.

## Accepted RAG expansion

- Use native PostgreSQL FTS (not BM25), exact identifier matching, Pinecone dense retrieval, and RRF.
- Compare lexical, dense, and hybrid retrieval on the same labeled questions.
- Section-aware chunking, authoritative version filtering, domain context, citations, and abstention are mandatory.
- Do not add a reranker, semantic answer cache, or agentic RAG unless evidence justifies it.
- Initial chunk and retrieval sizes are tunable, not guarantees.
- Polling remains the baseline.
