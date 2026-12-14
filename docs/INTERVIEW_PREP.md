# Interview preparation

## Planned topics

- Fintech payment lifecycle, settlements, refunds, chargebacks, and KYC/AML basics
- SQL joins, indexes, and transactions
- Maker-checker
- Idempotency and queue delivery
- Audit integrity
- Cache consistency
- S3 presigning and IAM
- RAG retrieval, citations, and token limits
- EC2 deployment and scaling

For each feature, explain the problem, alternatives, tradeoffs, implementation, failure modes, and measured validation.

## Phase 1.1 walkthrough

Start with [app.ts](../apps/api/src/app.ts). Supertest exercises the app without importing the [listener](../apps/api/src/server.ts). Request context precedes JSON parsing so even parser errors have an ID. Express 5 forwards rejected handler promises to the final error middleware. The [tests](../apps/api/tests/app.test.ts) check that unexpected errors receive a generic response and sensitive inputs stay out of logs. Liveness shows that HTTP works. Readiness stays at 503 while dependency health is unknown.

## Phase 1.2 walkthrough

Trace [connections](../apps/api/src/infrastructure/connections.ts) through [readiness](../apps/api/src/infrastructure/readiness.ts). Why use driver timeouts and an HTTP deadline? Returning an early response alone can leave commands pending. This implementation limits driver operations, disables offline buffering and shares each unresolved probe across callers. The [timeout test](../apps/api/tests/infrastructure.test.ts) exercises a stalled dependency and its recovery.

Explain why losing the cache yields 200 degraded while losing the queue yields 503. Disposable entries can be recomputed from PostgreSQL. Queue work needs durable intent and eventual reconciliation because every-second AOF flushing leaves a crash window. The outbox and fallback reads are planned work.

Follow [shutdown](../apps/api/src/shutdown.ts) from signal to resource closure. Explain why retries stop early while connected resources remain available to draining requests.

## Kickoff questions

- Why is this not a payment gateway?
- Why distinguish refunds from chargebacks?
- Why bind approvals to immutable targets and expected versions?
- Why is PostgreSQL authoritative for policy publication?
- Why use RRF rather than combining raw scores?
- Why is native FTS not BM25?
- How do you prevent stale policy retrieval and unauthorized case context?
- How do you distinguish citation existence from claim support?

Answers must reflect the actual implementation once it is built.
