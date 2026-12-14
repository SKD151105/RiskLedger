# RiskLedger

Merchant Risk Intelligence & Automation Platform

> Phase 1.2 adds local PostgreSQL, queue Redis, cache Redis and dependency-aware readiness. Synthetic fintech data only.

## Run the API locally

Use Node.js 22.18.0, npm 11.7.0 and Docker Desktop running Linux containers with Compose. Run these commands from the repository root in Bash. The first command creates a root `.env` with a random local password only if the file is missing.

```bash
if [ ! -f .env ]; then
  node <<'NODE'
const fs = require('node:fs')
const password = require('node:crypto').randomBytes(32).toString('hex')
const template = fs.readFileSync('.env.example', 'utf8')
const settings = template.replace('POSTGRES_PASSWORD=', 'POSTGRES_PASSWORD=' + password)
fs.writeFileSync('.env', settings, { flag: 'wx' })
NODE
fi
docker compose config --quiet
docker compose up -d --wait
docker compose ps
cd apps/api
test -f .env || cp .env.example .env
npm ci
npm run dev
```

The API runs directly on the host. The root [environment example](.env.example) defines PostgreSQL credentials and host ports shared by Compose and npm scripts. Keep the root password for the lifetime of the named database volume. PostgreSQL initializes the user and password only on first creation. Both real environment files are ignored by Git.

| Dependency | Default host endpoint | Root port variable | Inside the Compose network |
|---|---|---|---|
| PostgreSQL database `riskledger` | 127.0.0.1:5432 | POSTGRES_PORT | postgres:5432 |
| Queue Redis | 127.0.0.1:6379 | REDIS_QUEUE_PORT | redis-queue:6379 |
| Cache Redis | 127.0.0.1:6380 | REDIS_CACHE_PORT | redis-cache:6379 |

For a port conflict, set an available host port such as `POSTGRES_PORT=15432` in the root `.env`, rerun Compose and restart the API. Service names and container ports apply to clients on the Compose network. The [API environment example](apps/api/.env.example) contains host overrides, PORT (3000), NODE_ENV, LOG_LEVEL and CORS_ORIGINS. Use comma-separated HTTP(S) origins without paths or trailing slashes. An empty allowlist disables browser cross-origin access. API file values override the root file, and exported shell variables take precedence over both.

From a second terminal run

```bash
curl -i http://localhost:3000/api/v1/health/live
curl -i http://localhost:3000/api/v1/health/ready
```

Liveness returns 200 while the process serves HTTP. [Readiness](docs/API.md) returns 503 for a PostgreSQL or queue outage and 200 with degraded status for a cache-only outage. Redis may take a few seconds to reconnect.

Stop the API with Ctrl+C. From the repository root use `docker compose stop` to stop the services and `docker compose up -d --wait` to restart. `docker compose down` removes the project containers and network while retaining named volumes.

## Verify the API

From `apps/api`, run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` and `npm run build`. Use `npm run format` to apply Prettier. Ordinary tests use injected checks. With Compose healthy, run `npm run test:integration` for actual connections and cleanup. Use `npm start` after building to run the compiled server.

To reproduce a cache outage with the API running, use `docker compose stop redis-cache` from the root, check the two URLs above, then run `docker compose up -d --wait redis-cache` and check readiness again. Repeat individually with `redis-queue` or `postgres` to verify required dependency failures.

## Project documentation

Start with [the project tracker](docs/PROGRESS.md), followed by [requirements](docs/REQUIREMENTS.md) and [architecture](docs/ARCHITECTURE.md). See [AGENTS.md](AGENTS.md) for coding-agent instructions.

## Planned technology stack

- **API:** Node.js, TypeScript, and Express
- **Data:** PostgreSQL and Prisma
- **Queues and caching:** Redis and BullMQ
- **Ingestion:** Python, Pandas, and PyMuPDF
- **Retrieval and AI:** Pinecone, Bedrock Titan V2, and Nova Micro
- **File storage:** Private S3
- **Deployment and operations:** EC2, Docker Compose, GitHub Actions, GHCR, and CloudWatch
- **User interfaces:** React and Tailwind as the primary UI; a focused Retool console for bulk actions and approvals
