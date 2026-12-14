# Architecture

**Status:** Proposed.

```mermaid
flowchart TD
 UI[React UI / Retool console] --> API[Express API]
 API --> PG[(PostgreSQL)]
 API --> R[(Redis)]
 R --> W[BullMQ worker]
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
- Durable job intent/outbox and reconciliation are proposed to handle database/queue gaps.
- Cache and queue Redis should have isolated memory/eviction policies.
- Start with polling; use SSE only if justified.

## RAG retrieval and publication

1. Python extracts layout-aware text, chunks by section with token limits and page metadata, and indexes Titan V2 vectors in Pinecone.
2. PostgreSQL stores canonical text and the lexical index.
3. A query obtains active, authorized version IDs from PostgreSQL, runs filtered dense and lexical retrieval, merges results via RRF, and revalidates candidates against PostgreSQL.
4. Fetch authorized case evidence separately.
5. Nova Micro receives bounded context. Validate citation IDs and abstain or return excerpts when appropriate.
6. Publish a version atomically in PostgreSQL after verified indexing; clean old vectors asynchronously.

Treat documents as untrusted. The LLM has no access to mutation APIs.
