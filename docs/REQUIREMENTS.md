# Requirements

## Actors and operating constraints

- **Analyst:** Investigates and requests controls.
- **Manager:** Approves or rejects another user's request; cannot approve their own request.
- **Admin:** Manages users and policies.
- Merchant controls are simulated only.

## Functional requirements

- Validate and deduplicate synthetic INR CSV transactions. Store integer paise. Preserve refunds and chargebacks as separate events linked to payments.
- Compute configurable risk indicators for chargebacks, refunds, velocity, failures, and KYC. Record the rule version and evidence. Thresholds are fictional.
- Link cases to assessments with immutable rule versions and evidence. Track assignment, notes and workflow independently of SLA deadlines and breaches.
- Keep merchant lifecycle independent of payment acceptance and payout controls. Freeze bulk targets, action and expected feature versions at submission. Require a different manager to review, reject stale approvals and enforce optimistic concurrency during execution. Track each outcome.
- Append-only audit events for sensitive changes, atomic with business state.
- Provide a React/Tailwind dashboard with filtered analytics, cached where staleness is acceptable, and a focused Retool console for bulk actions and approvals.
- Provide private S3 uploads and downloads using short-lived, authorized presigned URLs. Verify uploads before processing.
- Provide policy RAG with document versions, page citations, relevance fallback, and usage limits. RAG does not execute actions.

## Proposed initial test target

Validate, rather than claim production scale, against 1,000 merchants, 100,000 transactions, and a bulk job of 1,000 merchants.

## Kickoff scope (2026-12-13)

The analyst investigates and requests controls. A manager approves or rejects another user's request. An admin manages users and policy versions. Payment acceptance and payout controls are separate. Restrictions are simulated only.

Proposed initial scale:

- 1,000 merchants
- 100,000 transactions
- 1,000 targets per bulk request
- 10 concurrent analysts

The dashboard freshness target is 60 seconds. Critical decisions use current database state. No real money, customer PII, or regulatory compliance claims.

## Mandatory RAG requirements

- Use heading-aware chunks with page ranges.
- Filter by active document version.
- Use PostgreSQL lexical retrieval and Pinecone dense retrieval with RRF.
- Match exact identifiers.
- Accept optional merchantId and caseId, authorize each and reject mismatched context.
- Validate citations and support abstention.
- Enforce usage budgets and perform labeled evaluation.
- Superseded documents must not enter generation context.
- Do not provide AI mutation tools.
