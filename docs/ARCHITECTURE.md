# Architecture

Phase 1.1 runs only the API process. The target architecture is a Node.js and strict TypeScript modular monolith. Express and the BullMQ worker run as separate processes sharing application modules and Prisma access. This keeps request handling independent of job execution while retaining one domain model.

```mermaid
flowchart TD
 UI[React and Tailwind dashboard] --> API[Express API]
 Ops[Retool approvals and bulk actions] --> API
 API --> PG[(PostgreSQL)]
 API --> C[(Cache Redis)]
 PG -->|outbox poll| W[BullMQ worker and dispatcher]
 W -->|enqueue| Q[(Queue Redis)]
 Q -->|consume| W
 W --> PG
 W --> P[Python ingestion]
 P --> PG
 API --> S3[Private S3]
 P --> S3
 P --> B[Bedrock]
 P --> V[Pinecone]
 API --> B
 API --> V
```

## Deployment and service boundaries

- API, workers, Python, PostgreSQL, and Redis run on one EC2 host using Compose.
- S3, Pinecone, and Bedrock are external services.
- Use an HTTPS reverse proxy. Do not expose the database or Redis publicly.
- A single host is a deliberate MVP limitation; backups and restore testing are required.
- PostgreSQL is authoritative.
- Commit outbox intent alongside the mutation. Dispatch with stable event IDs, retry and reconcile stalled work. Workers handle duplicate deliveries idempotently.
- Use separate Redis instances. Cache uses allkeys-lru for replaceable entries. Queue uses noeviction so pressure fails writes visibly and dispatch can retry. Monitor memory on both.
- Start with polling; use SSE only if justified.

## RAG retrieval and publication

1. Python extracts layout-aware text, chunks by section with token limits and page metadata, and indexes Titan V2 vectors in Pinecone.
2. PostgreSQL stores canonical text, GIN-backed FTS and exact identifiers.
3. A query obtains active, authorized version IDs from PostgreSQL, runs filtered dense and lexical retrieval, merges results via RRF, and revalidates candidates against PostgreSQL.
4. Fetch authorized case evidence separately.
5. Nova Micro receives bounded context. Validate citation IDs and abstain or return excerpts when appropriate.
6. Publish after verified indexing under the parent policy lock with stale-job guards and a partial unique index. See [publication protocol](DATABASE.md). Clean old vectors asynchronously.

Treat documents as untrusted. The LLM has no access to mutation APIs.

Require held-out [evaluation](BENCHMARKS.md), authorization tests and version filtering tests before RAG completion.
