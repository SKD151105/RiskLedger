# Architecture decisions

## Accepted decisions

- EC2 only; no Lambda.
- Private S3 presigned uploads and downloads.
- Pinecone Starter.
- PostgreSQL and Prisma.
- Redis and BullMQ.
- Python ingestion.
- Bedrock Titan V2 and Nova Micro, subject to access and credit checks.
- Custom RAG.
- Docker Compose.
- No Kafka, Kubernetes, or autonomous AI actions.
- React/Tailwind as the primary UI, plus a focused Retool console.
- RiskLedger is the accepted product name (working name; no trademark or repository availability check).
- Both frontends share the same authorized backend APIs.

## Rationale and alternatives

Rationale: relational integrity, asynchronous bulk jobs, inexpensive managed inference, dedicated vector search, and simple deployment.

Alternatives considered: pgvector, SQS/Lambda, and local embeddings. Revisit only when there is evidence.

## Proposed decisions

- Start with polling.
- Use an outbox and reconciliation.
- Separate cache and queue Redis policies.
- Separate Redis cache and queue instances are proposed for eviction isolation.

## Cost and service constraints

The estimate of `$0.144` per 1,000 generation queries used earlier assumed rates and token counts. It excludes all other charges and is not verified pricing.

AWS credits are `$200` per user; verify eligibility and expiry. Do not add paid external services.

## Accepted RAG expansion

- Use native PostgreSQL FTS (not BM25), exact identifier matching, Pinecone dense retrieval, and RRF.
- Compare lexical, dense, and hybrid retrieval on the same labeled questions.
- Section-aware chunking, authoritative version filtering, domain context, citations, and abstention are mandatory.
- Do not add a reranker, semantic answer cache, or agentic RAG unless evidence justifies it.
- Initial chunk and retrieval sizes are tunable, not guarantees.
- Polling remains the baseline.
