# Post-growth health audit — v141 baseline

Exact tested code `3657b8776fa958f019ab0d8db024d153165fa156`; final release `609f6c6421b1a014892327f85377e38be7cfbb6c`; [native CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52001880696/job/160783817323). Corpus: 13 canonical books, 93 physical shards, 179 canonical concepts, 17,719 nodes, 28,571 verified edges, 1,102 semantic claims, 15,862 receipts, 20,145 quarantined candidates. Exact graph SHA-256 `ec06435036d259d9e6b278a2fc6c87eb1ba41e4e475a2a9b536c24135d6b2d91`. All evidence gates unchanged.

## Shards and budgets

Sizes are bytes, gzip level 9 using the project's Node zlib budget method, not estimated transfers.

| Asset | Raw B | Gzip B | Gzip cap B | Remaining B | Headroom |
|---|---:|---:|---:|---:|---:|
| Web core | 124,327 | 23,916 | 65,536 | 41,620 | 63.5% |
| MCP core | 81,785 | 16,347 | 98,304 | 81,957 | 83.4% |
| Worker | 1,273,223 | 760,799 | 1,150,000 | 389,201 | 33.8% |
| Worker operational target | 1,273,223 | 760,799 | 920,000 | 159,201 | 17.3% |
| Largest web collection, iti | 536,431 | 37,473 | — | — | — |
| jat-22-10 web | 425,426 | 26,229 | — | — | — |
| mnd-2 web | 108,596 | 8,071 | — | — | — |
| Largest MCP entity adjacency, entity-05 | 456,270 | 96,274 | — | — | — |
| jat-22-10 MCP | 195,097 | 20,574 | — | — | — |
| mnd-2 MCP | 48,340 | 6,833 | — | — | — |

## Hosted native browser evidence

CI Linux HeadlessChrome/159, SwiftShader software WebGL. These are observed `requestAnimationFrame` callback timings, not physical GPU frame paint or a universal 60 FPS guarantee. 179 orbs in one instanced draw object; 114 render calls / 84,688 triangles / 2,520 points / 6,752 lines / 24 geometries / 2 textures for sample frame 6.

| Interaction | Result | p95 callback interval | Avg callback Hz |
|---|---:|---:|---:|
| Taṇhā native click | 64.3 ms click→RAF | 250.1 ms | 11.76 |
| Dhammapada portal | 68.5 ms click→RAF | 166.7 ms | 18.78 |
| Jātaka portal | 38.0 ms click→RAF | 133.4 ms | 20.27 |
| 1920 desktop idle | — | 150.0 ms | 15.96 |
| 1440 desktop idle | — | 83.3 ms | 21.71 |
| 1440 hover | — | 116.7 ms | 17.06 |
| 390 mobile idle | — | 50.0 ms | 39.08 |
| 1440 portal idle | — | 50.0 ms | 30.84 |
| Search 1440 | 0.9 ms processing; 11.5 ms input→observed | — | — |
| Search 390 | 2.4 ms processing; 17.4 ms input→observed | — | — |

Opening/typing search fetched zero unrequested titles and zero collection bodies on both sizes; cached local query 0.5 ms each. Native click long tasks >200ms: zero for Taṇhā/Dhp/Jātaka (Jātaka one 64ms task). Existing same-canvas/renderer regression passed. Mahāniddesa/Petavatthu measurements and five-viewport × three-language native layout checks are extended in the follow-up UX candidate and must be measured before release. The software-renderer frame rates indicate scope for future optimization; do not promise 60 FPS.

## Quarantine and sense audit

Top ten (8,982 / 20,145 = 44.59%):

| Target | Quarantined |
|---|---:|
| sacca | 1,643 |
| citta | 1,453 |
| dhamma | 893 |
| buddha | 885 |
| panna | 802 |
| bhikkhu | 784 |
| dana | 728 |
| magga | 672 |
| punna | 601 |
| sukha | 521 |

19,938 bilingual mismatches, 135 reviewed lexical overlaps, 48 name/title, 23 ambiguous (all dhamma in mnd–mnd-3), 1 semantic-rule mismatch. Six Sinhala-prefix suspects affect 2,224 one-sided rows: sacca 1325, dana343, magga183, sukha143, punna150, citta80. In 2,155 of these the suspect prefix is the sole Sinhala match; 69 have another hit. These are diagnostic hints, not blanket rejections. Examples: Dhp38 possessive/existential `ඇත්තේ`; Dhp6 `දන්නා` knowledge, not giving; Dhp89 `මගේ` mine, not road; Dhp51 `සුවඳ` fragrance and `සිත්කලු` attractive; Ud2.6#s03 vocative `පින්වත්`. Some verified rows also carry these words but have independent genuine mentions. A blanket lexicon removal would risk recall and established evidence; keep all existing candidates quarantined as before. No new semantic evidence asserted. Prioritize reviewed fingerprinted claims in mnd–mnd-3 and Vessantara jat-22-10 during the next ontology slot, with speech/context qualifiers and no causal reversal. Consider typed senses for dhamma only with exact bilingual review, not simple removal of the root.

Reproduce triage on a built checkout with `python scripts/audit_quarantine_noise.py > out/quarantine-noise-audit.json`. The report is quote-free and includes source-file SHA-256s, per-receipt fingerprints, candidate refs and advisory hint labels. The script never changes the matching/verification/export path; three regression tests check exact negative examples, verified records carrying suspect prefixes, and preservation of the reviewed ambiguous dhamma record.

## Heritage layout candidate local regression

Official Chrome for Testing headless shell 159.0.8154.112, SwiftShader, shared cloud CPU, separate from hosted baseline. All 15 viewport × locale combinations (1280/1366/1440/1920/390 × EN/SI/PI) passed actual header/HUD/inspector bounds and label collision checks. Actual visible MCP launcher on mobile. Native same-canvas/scene serial remained 1 for concept hydration and Dhp/Jātaka/Petavatthu/Mahāniddesa portal interactions; no >200ms click long task. Click→RAF observed: Taṇhā 118.9 ms, Dhp 40.5 ms, Jātaka 114.0 ms, Petavatthu 131.4 ms, Mahāniddesa 95.6 ms. Idle callback Hz 26.97 at 1920, 17.95 at 1440, 48.34 at 390; desktop hover 17.38; portal idle 31.93. Local search 0 unrequested shards; query processing 3.2/0.9ms desktop/mobile. These are environment-specific timings, not a like-for-like throughput uplift or hardware GPU benchmark.

The exact data pipeline reproduced all four hashes (graph, report, review candidates, receipt index) byte-for-byte. 261 Python + 370 web + 28 MCP + 9 frame + 7 shard tests = 675 local tests; 381/381 local grounding cases and 808 exact receipt occurrences. Preview Worker 761,095 B gzip; both core sizes unchanged. Production pinned Worker and live timings will be verified after hosted source/PR/main CI and deployment. No verified corpus or receipt changes.

- 2026-12-26T21:11:46.728606+00:00: Site v142 [PR #50](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/50), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52008165042). Heritage jewel Armillary, clean book list, one breadcrumb and all15 viewport × locale bounds passed native; 28,571 links,1,102 claims,15,862 receipts,179 canonical unchanged. 2,224 advisory quarantine hints only. 675 local tests,381/381 grounding,180 aliases,310 live routes. Worker 761,173 B gzip (+374), cores unchanged. Manual UX, rotation remains 1, queue leaves unchanged. [Audit](POST_GROWTH_HEALTH_AUDIT.md).
