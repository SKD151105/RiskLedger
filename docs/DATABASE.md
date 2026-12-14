# Database design

Proposed PostgreSQL model for Prisma. No migrations yet. Each entity has a primary key. Edges denote foreign keys, with optional relationships called out below.

## Pending Phase 1.3 corrections

The Phase 0 diagram and investigation notes below still show the earlier direct relationships. Before migrations, separate logical `risk_rules` from immutable `risk_rule_versions`, add `risk_findings` for per-assessment rule evidence and introduce `case_assessments` so one investigation can include multiple assessments. Confirm cardinalities and integrity constraints during schema review. Phase 1.2 only checks PostgreSQL connectivity.

## Phase 0 ERD

```mermaid
erDiagram
 users ||--o{ refresh_sessions : owns
 users |o--o{ cases : assigned
 users ||--o{ case_notes : writes
 merchants ||--o{ merchant_features : controls
 merchants ||--o{ transactions : receives
 transactions ||--o{ transaction_events : has
 merchants ||--o{ merchant_daily_metrics : aggregates
 merchants ||--o{ risk_assessments : assessed
 risk_rules ||--o{ risk_assessments : evaluates
 risk_assessments ||--o{ cases : prompts
 cases ||--o{ case_notes : contains
 cases ||--o{ case_attachments : includes
 files ||--o{ case_attachments : supplies
 files ||--o{ import_jobs : supplies
 import_jobs |o--o{ transactions : imports
 users ||--o{ bulk_requests : makes
 users |o--o{ bulk_requests : reviews
 bulk_requests ||--|{ bulk_items : freezes
 merchant_features ||--o{ bulk_items : targets
 users |o--o{ audit_events : acts
 merchants |o--o{ audit_events : concerns
 policy_documents ||--o{ document_versions : groups
 files ||--o{ document_versions : supplies
 document_versions ||--o{ policy_chunks : contains
 users ||--o{ assistant_query_logs : asks
 merchants |o--o{ assistant_query_logs : contextualizes
 cases |o--o{ assistant_query_logs : contextualizes
 rag_eval_runs ||--o{ rag_eval_results : measures
```

The outbox spans multiple workflows. Its unique event ID identifies a dispatch intent, with event type, aggregate reference, payload, attempts and dispatch time. Index pending work by status and next attempt. Consumers deduplicate by event or item ID in the transaction that records the effect. A crash after enqueue can cause duplicate delivery.

## Identity, payments and investigations

- users carry roles. refresh_sessions store a unique token digest, user, expiry and revocation time. Index by user and expiry. Rotation retires the previous session. Expired or revoked sessions cannot refresh.
- merchants carry lifecycle status. merchant_features has a unique (merchant_id, feature) key for payment acceptance and payouts, with independent state and nonnegative version. Each simulated state change increments its own version.
- transactions have a unique external ID, payment status, occurred_at, currency and bigint amount in minor units (initially synthetic INR paise). Index (merchant_id, occurred_at). Append refunds and chargebacks as distinct transaction_events with unique external event IDs, type, amount in the payment currency and occurrence time. Index (transaction_id, occurred_at).
- merchant_daily_metrics has a unique (merchant_id, day, currency) key. Recompute counts and minor-unit totals from source history on replay. Confirm reporting timezone, late events, denominators and windows before defining ratios.
- risk_rules stores immutable definitions unique by (rule_key, version). risk_assessments references the exact rule revision and preserves input evidence, evaluation window, result and time. Index (merchant_id, evaluated_at).
- cases reference assessments and derive the merchant through that link. Assignment is optional. Store workflow status separately from SLA due_at and breach history. A deadline can pass without a workflow change. Index (status, due_at) and (assignee_id, status). Order case_notes by (case_id, created_at). Case transitions, escalation and SLA pause rules await review.

## Controls and delivery

- bulk_requests bind maker, reason, action and immutable target snapshot at submission. Enforce unique (maker_id, idempotency_key) and reject key reuse with different content. Freeze bulk_items target and expected feature version, unique by (request_id, merchant_id, feature). Restrict writes to outcome fields after submission. Index (request_id, status).
- Pending requests move once to rejected or approved. Require an authorized manager distinct from the maker, a non-null checker on decision and a database check against self-review. Lock the pending request and validate snapshot versions against locked feature rows. Reject stale approvals. Commit approval, audit and outbox intent together.
- Approved work moves through processing to success, partial failure or failure based on item outcomes. Lock each item, skip terminal outcomes and conditionally update the target where version equals expected_version. Record a conflict on mismatch. Commit outcome, feature mutation and append-only audit together. Retry transient failures. Reconcile undispatched intents and stalled work.
- audit_events record actor or system origin, action, subject, reason, before/after, timestamp and request ID. Index (merchant_id, created_at). Deny application updates and deletes.

## Files and policy publication

- files hold unique private object key, expected size/type, verified hash and upload state. Pending uploads become verified or rejected after validation. Only verified files can feed import_jobs, case_attachments (unique case/file pair) or document_versions. Imports progress from queued to running to succeeded or failed. Preserve validation results and deduplicate source rows on retry.
- policy_documents holds logical identity. document_versions references policy and file. Allocate monotonically increasing version numbers under the parent row lock. Enforce unique (policy_id, version_number). policy_chunks reference a version with unique (version_id, ordinal), stable ID, heading, valid ordered page range, canonical text, search_vector and normalized identifiers.
- Proposed PostgreSQL indexes for publication and retrieval

```sql
CREATE UNIQUE INDEX one_active_per_policy
  ON document_versions (policy_id) WHERE status = 'active';
CREATE INDEX chunk_fts ON policy_chunks USING gin (search_vector);
CREATE INDEX chunk_identifiers ON policy_chunks USING gin (identifiers);
```

Use tsvector for FTS and text[] containment for exact identifiers. A policy can have zero active versions. Resolve active rows from PostgreSQL for retrieval and revalidate before responding.

Versions move from uploaded to indexing to verified, or failed. Bind each job to a version and indexing attempt. Verify the expected chunk IDs, content hashes and vector coverage before publication. Within one transaction lock the parent policy FOR UPDATE, recheck the attempt, verified state and publication intent, and reject an older candidate if a newer version is active or a newer indexing request supersedes it. Serialize indexing requests under the same lock and retain their sequence. Supersede the prior active row before activating the candidate and appending audit. Rollback preserves the old active version. Clean obsolete vectors asynchronously. Explicit rollback and abandoned newer requests need product decisions.

## Assistant and evaluation

assistant_query_logs store authorized optional merchant/case context, outcome, cited version/chunk IDs, latency and usage. Index (user_id, created_at). Avoid raw sensitive prompts. rag_eval_runs pin dataset split, corpus, model and retrieval configuration. rag_eval_results store expected and returned evidence, correctness, support, abstention, stale leakage, latency and tokens per unique (run_id, question_id). Retention and usage limits remain open.
