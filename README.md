# RiskLedger

Merchant Risk Intelligence & Automation Platform

> Phase 1.1 implements the HTTP foundation. Synthetic fintech data only.

## Run the API locally

Use Node.js 22.18.0 and npm 11.7.0. From the repository root in PowerShell run

```powershell
Set-Location apps/api
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Copy the optional environment file only on first setup. Defaults are development mode, port 3000, info logging and no allowed cross-origin requests. Set CORS_ORIGINS to comma-separated HTTP(S) origins without paths or trailing slashes.

Open http://localhost:3000/api/v1/health/live for HTTP 200. Readiness at `/api/v1/health/ready` returns 503 until database and Redis probes are implemented. Stop with Ctrl+C. For compiled execution run `npm.cmd run build` then `npm.cmd start`.

Run `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check` and `npm.cmd test` from apps/api. Use `npm.cmd run format` to apply Prettier.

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
