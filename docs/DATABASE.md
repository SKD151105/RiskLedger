# Database

**Status:** Draft; not migrated.

## Proposed tables

- `users` — role
- `merchants` — status, version
- `transactions` — unique external ID, merchant FK, amount in minor units, currency, status, timestamps
- `risk_rules` — version
- `risk_assessments` — merchant, rule version, evidence
- `cases` — merchant, assignee, SLA, status
- `case_notes`
- `bulk_requests` — maker, checker, immutable action/target snapshot, status
- `bulk_items` — unique request + merchant, outcome
- `audit_events` — actor, action, before/after, reason, timestamp
- `documents` — S3 key, hash, version, status
- `outbox` — event ID, dispatch status

## Proposed indexes

- `transactions(merchant_id, occurred_at)`
- `cases(status, due_at)`
- `audit_events(merchant_id, created_at)`
- `bulk_items(request_id, status)`

## Integrity and transaction requirements

Use foreign keys and transactions. Conditional updates and version checks prevent conflicting changes. Insert audit events in the same transaction as the mutation. Restrict audit update/delete privileges.

## Additional design requirements

- Separate merchant feature controls (`merchant_id`, feature, state, version) from merchant lifecycle status.
- Represent refunds and chargebacks as linked events rather than overwriting payment history. Define denominators and time windows explicitly.
- Add `policy_documents` (logical identity, `active_version_id`), `document_versions` (version, hash, S3 key, lifecycle), and `policy_chunks` (stable chunk ID, version FK, page range, heading, text, `tsvector`, structured identifiers).
- Add a GIN index on `tsvector`.
- PostgreSQL's active-version pointer is authoritative. Publish only after all chunks are indexed and verified.
- Add unique outbox event IDs and per-item idempotency constraints.

The final ERD and migration are pending.
