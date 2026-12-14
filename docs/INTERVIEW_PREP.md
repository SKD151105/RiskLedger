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
