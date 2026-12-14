# API contracts

## Implemented HTTP foundation

| GET route | Response |
|---|---|
| `/api/v1/health/live` | 200 `{"status":"ok"}` |
| `/api/v1/health/ready` | 200 when required dependencies respond, otherwise 503 |

Both are public. Liveness performs no dependency I/O. Readiness uses `Cache-Control: no-store` and always returns the same fields.

```json
{"status":"ready","checks":{"database":"up","queueRedis":"up","cacheRedis":"up"}}
```

Each check is `up` on success or `down` on failure or timeout. PostgreSQL runs `SELECT 1` and both Redis instances receive `PING` concurrently with a two-second probe deadline. The response omits connection details and exception messages.

| database | queueRedis | cacheRedis | HTTP | status |
|---|---|---|---|---|
| up | up | up | 200 | ready |
| up | up | down | 200 | degraded |
| down | either | either | 503 | not_ready |
| up | down | either | 503 | not_ready |

Responses echo X-Request-ID for 1–64 ASCII letters, digits, underscores or hyphens, otherwise generate a UUID. JSON limit is 100 KiB. Errors use `{"error":{"code":"NOT_FOUND","message":"Route not found","requestId":"..."}}`. Codes include INVALID_JSON (400), NOT_FOUND (404), BODY_TOO_LARGE (413), UNSUPPORTED_ENCODING (415) and INTERNAL_ERROR (500).

## Conventions

- All endpoints are under `/api/v1`.
- Validate inputs, authenticate, authorize, and paginate lists.
- Include request IDs and structured errors.
- Approval must reject self-approval and stale or conflicting requests.
- Upload completion verifies the expected key, size, and file type before ingestion.
- RAG returns an answer, citations, and fallback status.

## Planned endpoints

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

### Files

| Method | Path |
|---|---|
| `POST` | `/files/upload-url` |
| `POST` | `/files/:fileId/complete` |
| `GET` | `/files/:fileId/download-url` |

### Policies

| Method | Path |
|---|---|
| `POST` | `/policies` |
| `POST` | `/policies/:policyId/versions` |
| `POST` | `/policy-versions/:versionId/index` |

Create a version with a verified fileId. Indexing targets a specific version. Publication follows the [database protocol](DATABASE.md).

### Assistant

| Method | Path |
|---|---|
| `POST` | `/assistant/query` |

OpenAPI schemas and business error codes are pending.

## Proposed RAG contract extension

`POST /assistant/query` accepts a question and optional `merchantId`/`caseId`; reject inconsistent IDs and unauthorized access.

Return:

- Answer
- Status: `answered`, `abstained`, or `retrieval_only`
- Citations: chunk ID, document version, page range, and section
- Evidence references

Validate cited IDs against retrieved, authorized, active chunks; check support in evaluation. Do not send raw PII. Recheck the policy version before returning; retry or abstain if it changed.

Bulk requests bind immutable target IDs and expected feature versions. Return `202` after durable approval/dispatch intent, not after execution.
