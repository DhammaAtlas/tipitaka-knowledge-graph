# Command Search: bounded multilingual incremental ranking

Status: candidate from v159 main `403c510ac27ea963735fdbafa6622b88979ef01b`. The corpus, receipt and review data are unchanged. Release still requires the existing native browser, source, schema, grounding, budget and deployment gates.

## Measured result

An isolated Node benchmark used **18,330 searchable entries** from the entire current verified graph. It compared the previous source with this candidate using six alternating 260-query batches (52 mixed queries repeated five times). It checked full ordered IDs, rank and localized title on 312 combinations of query, language and scope against the prior source.

| Metric | Previous | Candidate |
| --- | ---: | ---: |
| Median batch time | 1,412.57 ms | 1,120.15 ms |
| Mean time per query within median batch | 5.43 ms | 4.31 ms |
| Exact comparison combinations | 312 | 312 |
| Network strategy (code) | Explicit title loading | Unchanged |

The mixed search workload is **1.26× faster** (20.7% less time). This is a CPU microbenchmark, not a site-wide speedup or FPS measurement. The benchmark is repeatable with `node scripts/benchmark-command-search.mjs --baseline web/src/.benchmark-prior-command-search.mjs` after placing the exact prior module alongside the current one; without a baseline it compares the current uncached full-scan path. Timing depends on runtime load; ordered equality is the deterministic requirement.

## Design decisions

| Chosen | Alternatives considered | Trade-off |
| --- | --- | --- |
| Reuse the last complete candidate set only when every new normalized query variant contains an old variant | Prefix-only shortcut, full substring/inverted index | Safe under compact aliases, Sinhala normalization and arbitrary edits. A full scan remains the correct fallback for broader or different queries. |
| Cache at most 4,096 ranked matches per immutable index snapshot in a WeakMap | Unlimited query history, persistent browser storage, memory-heavy n-gram postings | Bounded retention and automatic release with the snapshot; very broad queries stream and are not cached. No raw receipts or persistent/query-history storage. |
| Rerank localized titles and apply scope every time | Cache the rendered dropdown | Preserves locale joins, exact-reference routing, the canonical top-eight order and scope changes. No stale display on a new loaded shard, eviction or language change. |
| Keep existing explicit title loading and debounce unchanged | Preload all titles or put a worker in the startup path | No network fan-out, no new backend, no bundle/schema changes; search remains restricted to actually loaded results. |
| Use existing CI browser and grounding gates, plus ordered parity unit tests | Relax timing budgets for large books, replace native checks with synthetic ones | Requires native and production verification before release. No thresholds weakened. |

No claims or receipts are promoted. This change is independent of the expressly review-only Phase 2 PR.

## Local verification

- Re-fetched pinned BJT sources, ran ingestion/extraction/verification and documentation synchronization. The verification report, verified graph and quarantine SHA-256 hashes exactly match v159.
- 304 Python, 404 web, 28 MCP and 16 sharding/frame tests passed (752 total); 455/455 local grounding cases, 861 receipt occurrences; web build and growth checks passed.
- Web core 26,625 B gzip; MCP core 18,973 B; candidate Worker 791,597 B gzip, under the existing 920,000 B target. The generated data shards are byte-identical; the Vite vendor filename and manifest change and must be verified/pinned for deployment.
- Local Chromium launcher could not start because its installed executable is absent. Native browser verification is mandatory on the exact feature/PR/main candidate, including a new hydrated-title multilingual query sequence; no threshold or source gate is changed.
