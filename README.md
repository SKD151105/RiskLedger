# RiskLedger

Merchant Risk Intelligence & Automation Platform

> **Status:** Planning. No application code has been implemented yet. Synthetic fintech data only.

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
