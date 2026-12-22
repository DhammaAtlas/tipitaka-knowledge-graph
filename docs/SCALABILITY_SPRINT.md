# Priority-zero scalability sprint — 22 December 2026

This refactor does not ingest another verse or change a verified doctrinal claim. It starts from the verified Tiṃsatinipāta release: **21,408 links, 832 semantic claim receipts, 11,839 exact bilingual receipts, 74 physical packs, 12 canonical books**. The report SHA-256 is unchanged: `b38b03cf55999e607c0ae5112a3c54cb33b35fa36e03c1f3c8602749f4e4c6cf`.

## Startup transport

| Asset | Previous gzip bytes | Partitioned gzip bytes | Unchanged ceiling | Root headroom |
|---|---:|---:|---:|---:|
| Web core | 64,197 | 16,972 | 65,536 | 74.1% |
| MCP core | 92,095 | 10,211 | 98,304 | 89.6% |
| Worker (immutable DhammaAtlas asset origin) | 986,162 | 985,266 | 1,150,000 | 14.3% |

New web root raw 81,992 bytes; MCP root raw 50,985 bytes. The Worker is measured separately with the final pinned public asset URL; it no longer carries data bodies. CI retains the existing raw and gzip caps and rejects either startup index below 30% gzip headroom. No raised limit, dropped source receipt or new evidence.

- Root: stable entity catalogue, per-collection counts/coverage, compact heading ranges (only ownership coordinates), immutable manifest.
- Browser: existing `data/titles/<pack>.json` holds exact heading + semantic overview, and `data/collections/<pack>.json` holds the entire book shard. Default Galaxy can render book/hub/attestation summaries before loading any corpus rows. User-driven scope, concept, path, guided journey and title search load only relevant versioned overviews; explicit passages/full-verse mode load complete collection shards. The same exact edge IDs and receipts survive merge.
- MCP: compact exact membership bitmaps and multilingual stable entity search in the root. Scoped tools touch one physical shard. Global comparison, directed traversal and browsing fetch **16 fixed hashed incident adjacency partitions** on demand; their lossless tuple encoding preserves predicates, edge order and native locators. A semantic-only directed traversal need not retain structural data. Public source text and quote fields remain absent.

## Isolated 1× / 2× / 5× / 10× growth benchmarks

Run `node --expose-gc --max-old-space-size=4096 scripts/benchmark-core-growth.mjs` and `node --expose-gc --max-old-space-size=3072 mcp/benchmark-scale.mjs`. These in-memory synthetic fixtures never pass into the verifier, published assets, queue, or semantic corpus. The first concentrates the expansion in one physical book and grows chapter, verse, and semantic records; the second spreads receipt/edge volume across a synthetic 74-pack catalogue.

| Synthetic multiplier | Receipt rows | Nodes | Semantic claims | Web root gzip | MCP root gzip | Largest concentrated MCP partition raw |
|---|---:|---:|---:|---:|---:|---:|
| 1× | 11,839 | 11,875 | 845 | 855 | 551 | 2,380,914 |
| 2× | 23,678 | 23,744 | 1,691 | 859 | 554 | 4,880,923 |
| 5× | 59,195 | 59,349 | 4,228 | 863 | 553 | 12,403,418 |
| 10× | 118,390 | 118,692 | 8,456 | 864 | 555 | 25,349,407 |

The 74-pack MCP distribution benchmark (21,408 to 214,080 synthetic edges) held the root **42,351 raw bytes exactly constant**, gzip 3,839/3,841/3,839/3,841; the largest lazy partition at 10× was 3,275,318 raw bytes. These show near-flat startup roots as receipt and semantic volume grows with a fixed catalogue. Adding physical manifests and ontology entities introduces modest summary overhead, so releases must continue checking headroom. A single unusually large book can approach the 32 MiB asset ceiling; subdivide physical chapters rather than raise it. Browser all-book full view and worst-case cross-book browsing still need device/latency profiling. A bounded request count alone does not prove unlimited memory scaling.

## Documentation and rotation

`python scripts/sync_docs.py` produces report-derived current-candidate stats in README, architecture snapshot and queue, leaving verified release evidence and pending/completed leaves untouched. CI `--check` rejects drift. [Engineering rotation](ENGINEERING_ROTATION.json) defines the next bounded run and advances only after successful checks and deployment. No extra schedule.

Release verification: all 429 unit/web/MCP/sharding tests, 255/255 local and live MCP grounding cases (714 receipt occurrences), and all 240 public route hashes passed. Code feature, PR and main CI passed; final asset-only tree mirrored on code main. Public asset root tree `cfe731bdea7e46f7ef8ad779128f441a3164871c`; immutable public commit `5a0554e58806cb6cddd4797ff2b9db81e7ccca57`. No corpus leaf was completed during this architecture sprint.

## 22 December follow-up: Worker bundle guard and Cattāḷīsanipāta

Exact production worker gzip 836,198 bytes (previous 985,266; −149,068, 27.29% headroom against unchanged 1,150,000 cap). Composition audit found front-end JS/CSS and fonts, no embedded corpus rows; only four public OFL font binaries and two exact licence notices moved to checked static asset routes. No app or corpus data was removed or reclassified. Web core gzip 17,078 and MCP core 10,262. All 249 live assets, including fonts/licences, SHA256/length/MIME verified; 258/258 live MCP cases, 730 receipt occurrences. Main CI 51144947544 passed; 437 unit/web/MCP/sharding tests. The new jat-17 leaf includes 245 exact bilingual receipts, 385 verified edges (117 mentions,18 semantic,250 structural), 255 quarantined candidates; 21,793 total verified edges, 850 semantic, 12,084 receipts. Worker-size flatness across jat-18 remains to be measured; no premature claim. See the queue's verified release record.
