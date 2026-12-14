# Benchmarks

**Status:** No results yet.

Record hardware, dataset, versions, commands, warmup, concurrency, p50/p95/p99, throughput, and errors.

## Planned measurements

- Compare uncached SQL with cache-aside; measure cache hit rate and staleness.
- Test bulk execution throughput, worker crash/retry, duplicate requests, and partial failure.
- For RAG, measure labeled policy questions, retrieval recall@k, citation correctness, abstention, tokens, and latency.
- Never claim unmeasured improvements.

## Mandatory RAG evaluation plan

Create 60–100 labeled questions covering direct, paraphrased, exact-code, numeric-threshold, multi-section, stale-version, unanswerable, case-aware, and adversarial queries.

Separate tuning and held-out questions. Label relevant chunks/clauses and expected answers. Compare dense, lexical, and hybrid retrieval at identical k.

Report:

- Recall@k, precision@k, and MRR
- Answer correctness
- Claim-level citation support
- Correct and false abstention
- Stale leakage
- p50/p95
- Tokens and estimated cost

Record failures and corpus/version/model configuration. No results yet.
