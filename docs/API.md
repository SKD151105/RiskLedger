# API contracts

**Status:** Draft.

## Conventions

- All endpoints are under `/api/v1`.
- Validate inputs, authenticate, authorize, and paginate lists.
- Include request IDs and structured errors.
- Approval must reject self-approval and stale or conflicting requests.
- Upload completion verifies the expected key, size, and file type before ingestion.
- RAG returns an answer, citations, and fallback status.

## Endpoints

### Authentication

| Method | Path |
|---|---|
| `POST` | `/auth/login` |
| `POST` | `/auth/refresh` |

### Merchants

| Method | Path |
|---|---|
| `GET` | `/merchants` |
| `GET` | `/merchants/:id` |
| `GET` | `/merchants/:id/risk` |

### Cases

| Method | Path |
|---|---|
| `GET` | `/cases` |
| `PATCH` | `/cases/:id` |
| `POST` | `/cases/:id/notes` |

### Bulk requests

| Method | Path | Notes |
|---|---|---|
| `POST` | `/bulk-requests` | Idempotency key |
| `POST` | `/bulk-requests/:id/approve` | |
| `POST` | `/bulk-requests/:id/reject` | |
| `GET` | `/bulk-requests/:id/items` | |

### Analytics and audit

| Method | Path |
|---|---|
| `GET` | `/analytics/overview` |
| `GET` | `/audit-events` |

### Files and documents

| Method | Path |
|---|---|
| `POST` | `/files/upload-url` |
| `POST` | `/files/:id/complete` |
| `GET` | `/files/:id/download-url` |
| `POST` | `/documents/:id/index` |

### Assistant

| Method | Path |
|---|---|
| `POST` | `/assistant/query` |

OpenAPI schemas and error contracts are pending.

## Proposed RAG contract extension

`POST /assistant/query` accepts a question and optional `merchantId`/`caseId`; reject inconsistent IDs and unauthorized access.

Return:

- Answer
- Status: `answered`, `abstained`, or `retrieval_only`
- Citations: chunk ID, document version, page range, and section
- Evidence references

Validate cited IDs against retrieved, authorized, active chunks; check support in evaluation. Do not send raw PII. Recheck the policy version before returning; retry or abstain if it changed.

Bulk requests bind immutable target IDs and expected feature versions. Return `202` after durable approval/dispatch intent, not after execution.
