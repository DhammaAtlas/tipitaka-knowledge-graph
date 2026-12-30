# Tipiṭaka Cosmos: Sinhala & Pāli Knowledge Graph

A citation-first explorer of selected Buddha Jayanthi Tipiṭaka (BJT) collections. A cross-text hub links an entity to more than one canonical text through verified evidence. The verified candidate's exact scope is generated below; see the [ordered corpus queue](docs/INGESTION_QUEUE.json) for completed public releases and remaining units.

## Hosted explorer

[Open Tipiṭaka Cosmos on Firebase Hosting](https://dhamma-atlas-tipitaka.web.app/) · [Open Tipiṭaka Cosmos on ChatGPT Sites](https://dhammapada-cosmos.laceypigeon64.chatgpt.site)

The hosted explorer defaults to English on a first visit (saved and explicit Sinhala/Pāli choices are honored) and **Galaxy Cosmos**: distinct luminous procedural spiral book galaxies, tilted decorative orbital rings and spaced gold concept hubs. The warm Puskola-inspired masthead has separate Filters and Menu controls; the HUD identifies weighted, representative evidence-summary links backed by actual book–concept attestations separately from the total verified corpus edges (not semantic claims). Default labels prioritize ten desktop bridge concepts or four on portrait screens, with additional labels available on focus and zoom. **Concept Web** isolates doctrinal links; **Full Verses** loads the selected book or chapter on demand. Filter by topic or canonical book and its nested chapters, or search in English, Sinhala, Sinhala-script Pāli and Romanized Pāli. Attestation filaments summarize verified references; they are not additional semantic claims. On browsers without WebGL, the 2D constellation keeps the same book structure and inspection controls. Exact BJT passages are read from the pinned Path Nirvana source and verified in the browser; the public graph files never republish the verse text. Each receipt keeps both Tipitaka.lk source links.

## Evidence-led exploration

Choose a book to expand its actual physical collections, chapters and verified connections, or a weighted summary link to inspect supporting evidence. Each canonical concept has a directional dossier, with explicit evidence scope, conditions, outcomes, restraints, and across-book comparison. Guided journeys and directed Sutta Paths support evidence-only Fly Path playback, with exact bilingual receipts and a reduced-motion/2D alternative. Choose a full warm parchment or dark ink dossier for reading; no claim is created by the visualisation. The exact current build passes native Chromium regression checks across English, Sinhala and Pāli at 1440, 1920 and 390px; native 3D is complemented by accessible SVG fallback.

## Engineering and UI/UX review

[Full engineering, UI/UX, data and deployment review log](docs/FULL_ENGINEERING_UI_UX_REVIEW_LOG.md) · [Run history](docs/RUN_HISTORY.md) · [Architecture snapshot](docs/ARCHITECT_SNAPSHOT.md) · [Quality metrics](docs/QUALITY_METRICS.json). Updated after each verified release; historical details remain explicitly labelled.

## Verified release files

**Verified release baseline:** Site v167 ([PR #77](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/77), [final main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52633541496)). 255 canonical concepts, 33,139 verified links, 1,350 semantic claims, 17,185 exact paired receipts, 206 cross-text hubs and 23,477 held candidates; 792 tests, 494/494 live MCP checks, 255/255 ranked aliases and 361/361 exact live route checks. Worker 800,465 gzip B; web core 30,144; MCP core 20,007. Both hosts verified. [Ontology review](docs/ONTOLOGY_255_REVIEW.md).

**v168 bilingual UX change:** [Petavatthu final scope review](docs/PETAVATTHU_FINAL_EDITORIAL_REVIEW.md) covers all 39 previously verified Petavatthu editorial explanations (24 newly localized). This is a presentation-only change; no new source evidence or claims. Consult the [release queue](docs/INGESTION_QUEUE.json) for the exact tested and deployed version.

**Prior verified bilingual quality release:** Site v153 [PR #62](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/62), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52163669048). Thirty Sinhala editorial scopes: Therīgāthā 101/101 complete, Petavatthu 15/39, all books 977/1,200 (223 pending). Graph, report, 29,655 verified links, 1,200 semantic claims, 16,159 receipts, 214 canonical concepts, 199 hubs, 98 packs/13 books and 20,992 held unchanged. Read-only triage 2,261 hints, zero promotions; no measured precision/recall claim. 716 local tests, 427/427 live grounding checks and 821 receipts, 214/214 alias queries, 325 live routes (323 exact plus two strictly normalized host HTML appendices), 642 immutable asset routes. Worker 780,917 B gzip (+2,013), Web 25,516/MCP 18,024 B. Actual public SI/EN/PI thig106.13#s64 and pv1.1#s02 receipts and scope fingerprints exact; no horizontal overflow; SVG fallback only. Native feature/PR/main CI passed. Guarded Firebase same-SHA retry passed after upstream 503, seven sampled routes identical. Rotation 3→0; next kn-mn-9. [Review](docs/THERIGATHA_FINAL_PETAVATTHU_FIRST_REVIEW.md).

**Prior verified release:** Site v152 [PR #61](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/61), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52150559279). Eleven canonical path-factor/knowledge/liberation headwords (214 total), 25 exact bilingual mentions and 11 fingerprinted semantic claims. Total 29,655 verified links, 1,200 semantic claims, 16,159 unchanged source receipts, 199 hubs, 98 packs/13 books and 20,992 held unchanged. 714 local tests, 427/427 live MCP checks and 821 receipt occurrences, 214/214 Romanized aliases, 325 live routes (323 exact and two strictly normalized host HTML appendices), 642 immutable asset routes. Worker 778,904 B gzip (+853), Web 25,516/MCP 18,024 B. Actual public SI/EN/PI mnd8.11#s04 exact source links and receipt fingerprints; no horizontal overflow; SVG fallback only. Native feature/PR/main CI passed. Firebase exact main CI green, six sampled routes identical. Rotation 2→3; next bilingual UX, then pending kn-mn-9. [Review](docs/ONTOLOGY_214_REVIEW.md).

**Prior verified corpus release:** Site v151 ([PR #59](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/59), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52128810683)). Mahāniddesa chapter 8: 60 exact bilingual receipts, 150 new verified links (67 lexical,12 semantic,71 structural),88 held; 29,619 links,1,189 claims,16,159 receipts,203 canonical concepts,198 hubs. 711 checks,413/413 live grounding,203/203 ranked aliases,325 routes. Worker778,051 gzip bytes. [Review](docs/MAHANIDDESA_PASURA_REVIEW.md).

**Prior verified ontology release:** Site v148 ([PR #56](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/56), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52079855531)). 203 canonical concepts; 132 new exact verified links, including 10 semantic claims. Total29,286 links,1,167 claims,16,041 unchanged receipts,197 hubs. 700 tests,407/407 live grounding,203/203 ranked aliases,319/319 routes. Worker772,464 gzip bytes. [Review](docs/ONTOLOGY_203_REVIEW.md).

**Prior verified corpus release:** Site v147 ([PR #55](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/55), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52064325420)). Mahāniddesa chapter 6: 80 exact bilingual receipts and 201 verified links (98 mentions,13 semantic,90 structural). Total29,154 links,1,157 claims,16,041 receipts,191 canonical concepts and190 hubs. 696 tests,404/404 live grounding,319/319 routes. Worker771,223 gzip bytes. [Review](docs/MAHANIDDESA_JARA_REVIEW.md).

**Prior verified corpus release:** Site v146 ([PR #54](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/54), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52055077327)). Mahāniddesa chapter 5: 40 exact bilingual receipts and 115 verified links (57 mentions,10 semantic,48 structural). Total28,953 links,1,144 claims,15,961 receipts,191 canonical concepts and190 hubs. 691 tests,401/401 live grounding,316/316 routes. Worker768,592 gzip bytes. [Review](docs/MAHANIDDESA_PARAMA_REVIEW.md).

**Prior verified quality release:** Site v145 ([PR #53](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/53), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52041934723)). 30 additional Sinhala Therīgāthā explanations; 28,838 verified links,1,134 semantic claims,15,921 receipts and191 canonical concepts unchanged. 686 tests,398/398 live grounding,313/313 routes. Worker766,294 gzip bytes. [Review](docs/THERIGATHA_SECOND_SINHALA_SCOPE_REVIEW.md).

**Prior verified ontology release:** Site v144 ([PR #52](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/52), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52032613003)). 191 canonical concepts, 78 new exact bilingual links (60 mentions,18 semantic claims), total 28,838 verified links,1,134 semantic claims,15,921 exact receipts and190 hubs across13 canonical books. 685 tests,398/398 live grounding,313/313 routes. Worker764,926 gzip bytes. [Review](docs/ONTOLOGY_191_REVIEW.md).

**Prior verified corpus release:** Site v143 ([PR #51](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/51), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52019705840)). Mahāniddesa chapter 4: 59 new exact bilingual receipts and 189 verified links, including 14 scoped claims. Total 28,760 verified links, 1,116 semantic claims, 15,921 receipts and 184 hubs across 13 canonical books. 681 tests, 384/384 live grounding and 313/313 routes. Worker 763,160 gzip bytes. [Source scope](docs/MAHANIDDESA_SUDDHA_REVIEW.md).

**Prior verified UI release:** Site v142 ([PR #50](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/50)). Heritage jewel Armillary, responsive viewport and audit; all 28,571 links/15,862 receipts byte-identical. 381/381 grounding and310/310 routes. Worker 761,173 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52008165042) · [Health audit](docs/POST_GROWTH_HEALTH_AUDIT.md).

**Prior verified corpus release:** Site v141 ([PR #49](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/49)). Mahāniddesa chapter 3, 45 new bilingual receipts and 173 links. Total 28,571 verified links,1,102 claims,15,862 receipts; 381/381 live grounding and310/310 routes. Worker 760,799 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52001880696) · [Review](docs/MAHANIDDESA_DUTTHA_REVIEW.md).

**Prior verified quality release:** Site v140 ([PR #48](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/48)). 20 Sinhala Therīgāthā editorial scope renderings, source transport backoff without changing a single pin. Total 28,398 links, 15,817 unchanged receipts; 378/378 live grounding and 307 routes. Worker 759,103 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51986972658) · [Review](docs/THERIGATHA_SINHALA_SCOPE_REVIEW.md).

**Prior verified ontology release:** Site v139 ([PR #47](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/47)). 179 canonical headwords; 32 new mentions and 4 scoped claims. Total 28,398 links, 15,817 unchanged receipts; 378/378 live grounding and 307 routes. Worker 757,246 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51976495517) · [Review](docs/ONTOLOGY_179_REVIEW.md).

**Prior verified corpus release:** Site v138 ([PR #46](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/46)). Mahāniddesa chapter 2, 114 new exact bilingual receipts and 369 verified links, including 11 scoped claims. Total 28,362 links, 15,817 receipts; 375/375 live grounding and 307 routes. Worker 756,268 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51837817430) · [Source scope](docs/MAHANIDDESA_GUHA_SCOPE.md).

**Prior verified corpus release:** Site v137 ([PR #45](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/45)). Mahāniddesa chapter 1, 69 new exact bilingual receipts and 201 verified links, including 12 scoped claims. Total 27,993 links, 15,703 receipts; 372/372 live grounding and 304 routes. Worker 753,521 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51825843974) · [Source scope](docs/MAHANIDDESA_KAMA_SCOPE.md).

**Prior verified UI release:** Site v136 ([PR #44](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/44)). 30 reviewed Sinhala explanations for existing Theragāthā claims, coverage 84/148. Corpus unchanged at 27,792 verified links and 15,634 exact receipts. 369/369 live grounding, 301 routes, Worker 750,962 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51815157834) · [Editorial review](docs/THERAGATHA_EDITORIAL_PARITY.md).

**Prior verified ontology release:** Site v135 ([PR #43](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/43)). 167 canonical concepts, +194 verified links including six scoped semantic claims; 27,792 links, 1,062 semantic receipts, 15,634 exact bilingual receipts and 178 cross-text hubs. 369/369 live grounding, 301 routes, Worker 747,484 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51804960123) · [Ontology review](docs/ONTOLOGY_167_REVIEW.md).

**Prior verified corpus release:** Site v134 ([PR #42](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/42)). Vessantara: 781 exact BJT receipts, +930 verified links, 9 scoped semantic claims. 27,598 links, 1,056 semantic edges, 15,634 receipts, 167 cross-text hubs. 355/355 live grounding, 301 live routes; Worker 746,425 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51792738051) · [Source scope](docs/VESSANTARA_SOURCE_SCOPE.md).

**Prior verified corpus release:** Site v133 ([PR #41](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/41)). Ummagga: 310 exact BJT receipts, +448 verified links, 10 scoped semantic claims. 26,668 links, 1,047 semantic edges, 14,853 receipts, 167 cross-text hubs. 352/352 live grounding, 298 live routes; Worker 743,423 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51776154737) · [Source scope](docs/UMMAGGA_SOURCE_SCOPE.md).

**Prior verified UX release:** Site v132 ([PR #40](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/40)). 26 Sinhala editorial notes, Sutta Nipāta 67/67 and Khuddakapāṭha 11/11; 40 exact sampled receipts, five candidate held mentions retained for review. Corpus and receipts unchanged (26,220 links, 1,037 semantic claims, 14,543 exact receipts). 349/349 live MCP, 295 routes, Worker 740721 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51764204726) · [Scope and evidence review](docs/SNP_KHP_EDITORIAL_AND_EVIDENCE_REVIEW.md).

**Prior verified ontology release:** Site v131, 155 canonical concepts ([PR #39](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/39)). 105 new verified links (99 exact mentions, six semantic claims), 26,220 verified links, 1,037 semantic claims and 14,543 unchanged exact receipts. 349/349 live grounding, 156 ranked aliases and 295 live routes; Worker 738660 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51751767436) · [Ontology review](docs/ONTOLOGY_155_REVIEW.md).

**Prior verified corpus release:** Site v130 ([PR #38](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/38)). Vidhura: 321 exact BJT receipts, +429 verified links, 13 scoped semantic claims. 26,115 links, 1,031 semantic edges, 14,543 receipts, 159 cross-text hubs. 337/337 live grounding, 295 live routes; Worker 737,611 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51729729576) · [Source scope](docs/VIDHURA_SOURCE_SCOPE.md).

**Prior verified corpus release:** Site v129 ([PR #37](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/37)). Mahānāradakassapa: 191 exact BJT receipts, +297 verified links, 10 scoped semantic claims. 25,686 links, 1,018 semantic edges, 14,222 receipts, 159 cross-text hubs. 334/334 live grounding, 292 live routes; Worker 734,985 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51718891410) · [Source scope](docs/MAHANARADA_SOURCE_SCOPE.md).

**Prior verified editorial release:** Site v128 ([PR #36](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/36)). 55 additional Sinhala editorial notes, Udāna 35/35 and Itivuttaka 38/38; source texts, 25,389 links, 1,008 semantic claims and 14,031 receipts unchanged. 331/331 live grounding, 289 verified live routes; Worker 732,606 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51710223711) · [Editorial scope parity](docs/UDANA_ITIVUTTAKA_EDITORIAL_PARITY.md).

**Prior verified ontology release:** Site v127, 143 canonical concepts ([PR #35](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/35)). 106 new verified links (98 exact mentions, eight semantic claims), 25,389 verified links, 1,008 semantic claims and 14,031 unchanged exact receipts. 331/331 live grounding, 108 ranked aliases and 289 live routes; Worker 729,234 gzip bytes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51695576041) · [Ontology review](docs/ONTOLOGY_143_REVIEW.md).

**Prior verified corpus release:** Site v126, Bhūridatta ([PR #34](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/34)). 199 receipts, 239 new verified links (9 semantic claims), 210 held; 25,283 verified links, 1,000 semantic claims and 14,031 exact receipts. 595 checks, 316/316 live grounding, 289 routes; Worker reduced to 727,580 gzip bytes (−184,753) via immutable vendor-only split. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51679766280) · [Live receipt](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/?node=jat224.6%23s5107&lang=si) · [Source audit](docs/JATAKA_MAHA_BHURIDATTA_SOURCE.md).

**Prior verified corpus release:** Site v125, Khaṇḍahāla ([PR #33](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/33)). 170 exact receipts, 211 new verified edges, 10 semantic claims, 102 held; 25,044 total verified links. 587 checks and 313/313 live grounding, 285 routes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51662201709) · [Source audit](docs/JATAKA_MAHA_KHANDAHALA_SOURCE.md).

**Prior verified UI release:** Site v124, Sinhala Dhammapada editorial scope parity ([PR #32](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/32)). All 81 verified Dhammapada editorial notes now have Sinhala rendering; 72 independently reviewed additions. Corpus and receipts unchanged. 579 checks (full CI Python; local 181 completed), 310/310 MCP grounding, 282 live routes, Worker 910,653 gzip. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51649103397) · [Scope notes](docs/DHAMMAPADA_EDITORIAL_PARITY.md).

**Prior verified ontology release:** Site v123, canonical ontology 131 (PR #31). 90 exact bilingual mentions and 5 scoped semantic links; 24,833 verified links, 981 semantic claims, 13,662 receipts, 149 cross-text hubs. 577 tests, 310/310 local and live MCP checks, 282 verified public routes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51634915864) · [Live concept](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/?node=good_friendship&lang=si).

**Prior verified corpus release:** Site v122, Mahānipāta Nimī (PR #30). 165 exact bilingual receipts, six genuine 2:1 range alignments, 298 added verified links (118 lexical, 14 scoped semantic, 166 structural), 159 quarantined candidates; 24,738 verified links, 976 semantics, 13,662 receipts, 84 physical collections and 142 cross-text hubs. All prior records preserved; 575 tests, 307/307 exact local and live MCP checks, 282 verified live routes. [Main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51611312741) · [Live range receipt](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/?node=jat222.4%23s4757&lang=si).

**Prior verified performance release:** Site v121 ([PR #29](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/29), exact main [CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51595096149)). Corpus unchanged: 24,440 verified edges, 13,497 exact receipts and 83 physical packs. Persistent renderer, zero unrequested search shard requests, instanced canonical orbs, incremental loader and pointer-stable book portals; 567 unit checks, 304/304 live MCP grounding, 38/38 alias checks, 279/279 live routes (277 exact, two host-injected HTML suffixes verified). Hosted main trusted event-to-RAF Taṇhā 42.6 ms, Dhammapada 37.0 ms, Jātaka 32.1 ms; no >200 ms Long Tasks on these clicks. Search observed 14.3 ms desktop / 22.9 ms mobile; processing 0.7 / 0.4 ms; zero unrequested titles/bodies. Software-renderer callback timing is not universal GPU FPS. See [performance evidence and limitations](docs/PERFORMANCE_MEASUREMENTS.md).


**Earlier corpus release:** Site v119, [PR #27](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/27), native Mahānipāta Sāma story. [Exact main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51469868138) passed; 538 local tests and 304/304 local/live grounding checks (770 exact receipt occurrences), 277 mandatory exact asset routes and both normalized HTML entrypoints. 125 exact bilingual receipts covering native numbered Pāli stanzas4618–4742 (one-to-one, no fabricated ranges), 45 strict lexical mentions and 11 scoped semantic claims across eight receipts, 182 new verified links overall and 110 quarantined candidates. Corpus now 24,440 verified links, 962 semantic claims, 119 canonical concepts, 13,497 receipts, 83 physical shards, 12 canonical books and 142 cross-text hubs. All prior 24,258 verified edges and 13,372 receipt metadata preserved. Only Sāma leaf completed; remaining stories pending. [Engineering release evidence](docs/FULL_ENGINEERING_UI_UX_REVIEW_LOG.md) · [Corpus queue](docs/INGESTION_QUEUE.json).

[`release-assets/`](release-assets/) mirrors the latest verified public graph and MCP indexes on `main`. This snapshot contains generated assets only, not raw BJT files or verbatim Sinhala receipts. The live site uses an immutable, quote-free commit in [DhammaAtlas/tipitaka-release-assets](https://github.com/DhammaAtlas/tipitaka-release-assets), while the code repository retains the identical `cosmos-release-assets` tree for reproducibility and rollback. Follow the [ingestion queue](docs/INGESTION_QUEUE.json) and [deployment migration record](docs/DEPLOYMENT_MIGRATION.md) for the exact deployed asset and code identities.

The verifier reports full canonical lexical-target coverage per collection. Editorial conditions delimit claims; parallel passages may support the same relation and do not count as different doctrines. Uncertain or one-sided lexical matches remain unpublished. See the [verification report](graph/verification_report.json) for audit and scope details.

## Current verification statistics

<!-- BEGIN GENERATED VERIFICATION STATS -->

Generated from the current verifier output by `python scripts/sync_docs.py`. These are **candidate** counts, not a deployment claim. The independently recorded public release remains in [`latest_release`](docs/INGESTION_QUEUE.json).

| Metric | Current verified candidate |
|---|---:|
| Canonical books (partial scope is possible) | 14 |
| Physical collection shards | 110 |
| Verified connected nodes | 19,692 |
| Verified edges | 34,335 |
| Structural edges | 19,114 |
| Lexical mentions | 13,802 |
| Semantic claim receipts | 1,419 |
| Distinct directed semantic triples | 855 |
| Distinct semantic supporting receipts | 1,065 |
| Exact bilingual receipts | 17,510 |
| Quarantined candidates | 24,341 |
| Canonical entities | 263 |
| Contextual phrases | 82 |
| Cross-text hubs | 237 |
| Hubs in all indexed canonical books | 10 |
| Hubs in all indexed physical collections | 0 |
| Isolated exported nodes | 0 |
| Integrity audit | Passed |

<details>
<summary>Current physical collection counts</summary>

| Physical collection | Exact receipts | Verified edges | Semantic claim receipts | Lexical mentions | Quarantined |
|---|---:|---:|---:|---:|---:|
| Dhammapada (`dhp`) | 423 | 1,066 | 82 | 561 | 1,259 |
| Udāna (`ud`) | 618 | 1,479 | 43 | 738 | 1,012 |
| Itivuttaka (`iti`) | 815 | 1,915 | 49 | 939 | 1,558 |
| Sutta Nipāta · Uragavagga (Sn 1) (`snp`) | 262 | 494 | 9 | 211 | 425 |
| Sutta Nipāta · Cūḷavagga (Sn 2) (`snp-2`) | 205 | 438 | 11 | 208 | 394 |
| Sutta Nipāta · Mahāvagga (Sn 3) (`snp-3`) | 459 | 943 | 22 | 450 | 724 |
| Sutta Nipāta · Aṭṭhakavagga (Sn 4) (`snp-4`) | 210 | 400 | 12 | 162 | 474 |
| Sutta Nipāta · Pārāyanavagga (Sn 5) (`snp-5`) | 171 | 378 | 14 | 174 | 309 |
| Khuddakapāṭha (`khp`) | 96 | 209 | 11 | 93 | 197 |
| Theragāthā · Ekakanipāta (One-Verse Chapter) (`thag`) | 240 | 529 | 12 | 157 | 237 |
| Theragāthā · Dukanipāta (Two-Verse Chapter) (`thag-2`) | 146 | 304 | 3 | 106 | 169 |
| Theragāthā · Tikanipāta (Three-Verse Chapter) (`thag-3`) | 64 | 138 | 9 | 49 | 74 |
| Theragāthā · Catukkanipāta (Four-Verse Chapter) (`thag-4`) | 59 | 120 | 6 | 43 | 53 |
| Theragāthā · Pañcakanipāta (Five-Verse Chapter) (`thag-5`) | 72 | 143 | 4 | 55 | 118 |
| Theragāthā · Chakkanipāta (Six-Verse Chapter) (`thag-6`) | 98 | 218 | 10 | 96 | 101 |
| Theragāthā · Sattakanipāta (Seven-Verse Chapter) (`thag-7`) | 40 | 74 | 1 | 28 | 27 |
| Theragāthā · Aṭṭhakanipāta (Eight-Verse Chapter) (`thag-8`) | 27 | 57 | 1 | 26 | 31 |
| Theragāthā · Navakanipāta (Nine-Verse Chapter) (`thag-9`) | 10 | 38 | 3 | 24 | 25 |
| Theragāthā · Dasakanipāta (Ten-Verse Chapter) (`thag-10`) | 77 | 157 | 4 | 69 | 94 |
| Theragāthā · Ekādasanipāta (Eleven-Verse Chapter) (`thag-11`) | 12 | 28 | 2 | 13 | 10 |
| Theragāthā · Dvādasakanipāta (Twelve-Verse Chapter) (`thag-12`) | 24 | 49 | 4 | 19 | 30 |
| Theragāthā · Terasanipāta (Thirteen-Verse Chapter) (`thag-13`) | 14 | 43 | 4 | 24 | 19 |
| Theragāthā · Cuddasanipāta (Fourteen-Verse Chapter) (`thag-14`) | 30 | 75 | 8 | 35 | 22 |
| Theragāthā · Soḷasanipāta (Sixteen-Verse Chapter) (`thag-16`) | 34 | 94 | 10 | 48 | 49 |
| Theragāthā · Vīsatinipāta (Twenty-Verse Chapter) (`thag-20`) | 254 | 523 | 11 | 248 | 299 |
| Theragāthā · Tiṃsanipāta (Thirty-Verse Chapter) (`thag-30`) | 110 | 248 | 14 | 121 | 126 |
| Theragāthā · Cattālīsanipāta (Forty-Verse Chapter) (`thag-40`) | 40 | 94 | 9 | 44 | 56 |
| Theragāthā · Paññāsanipāta (Fifty-Verse Chapter) (`thag-50`) | 56 | 142 | 12 | 73 | 80 |
| Theragāthā · Saṭṭhinipāta (Sixty-Verse Chapter) (`thag-60`) | 70 | 152 | 10 | 71 | 88 |
| Theragāthā · Mahānipāta (Great Chapter) (`thag-70`) | 73 | 158 | 11 | 73 | 112 |
| Therīgāthā (`thig`) | 66 | 171 | 10 | 67 | 76 |
| Therīgāthā · Tikanipāta and Catukkanipāta (`thig-3-4`) | 37 | 86 | 8 | 32 | 48 |
| Therīgāthā · Pañcakanipāta (`thig-5`) | 72 | 153 | 12 | 57 | 66 |
| Therīgāthā · Chakkanipāta (`thig-6`) | 55 | 111 | 8 | 40 | 75 |
| Therīgāthā · Sattanipāta (`thig-7`) | 24 | 53 | 9 | 17 | 28 |
| Therīgāthā · Chapters 8, 9, 11, 12, 16, 20, 30, 40 and Mahānipāta (`thig-8-11`) | 337 | 629 | 54 | 225 | 374 |
| Vimānavatthu · Pīṭhavagga (Vv 1) (`vv`) | 154 | 288 | 9 | 108 | 264 |
| Vimānavatthu · Cittalatāvagga (Vv 2) (`vv-2`) | 115 | 201 | 8 | 67 | 171 |
| Vimānavatthu · Pāricchattakavagga (Vv 3) (`vv-3`) | 144 | 275 | 10 | 111 | 215 |
| Vimānavatthu · Mañjeṭṭhakavagga (Vv 4) (`vv-4`) | 168 | 314 | 13 | 121 | 213 |
| Vimānavatthu · Mahārathavagga (Vv 5) (`vv-5`) | 190 | 327 | 12 | 111 | 230 |
| Vimānavatthu · Pāyāsivagga (Vv 6) (`vv-6`) | 66 | 129 | 8 | 45 | 110 |
| Vimānavatthu · Sunikkhittavagga (Vv 7) (`vv-7`) | 173 | 299 | 10 | 105 | 232 |
| Petavatthu · Uragavagga (Pv 1) (`pv`) | 94 | 161 | 9 | 46 | 104 |
| Petavatthu · Ubbarīvagga (Pv 2) (`pv-2`) | 282 | 463 | 10 | 158 | 285 |
| Petavatthu · Cūḷavagga (Pv 3) (`pv-3`) | 130 | 211 | 9 | 62 | 167 |
| Petavatthu · Mahāvagga (Pv 4) (`pv-4`) | 298 | 510 | 11 | 185 | 397 |
| Buddhavaṃsa (`bv`) | 267 | 496 | 9 | 218 | 258 |
| Dīpaṅkara, Koṇḍañña and Maṅgala (`bv-1-3`) | 116 | 172 | 9 | 44 | 127 |
| Sumana, Revata and Sobhita (`bv-4-6`) | 128 | 201 | 8 | 62 | 128 |
| Anomadassī, Paduma and Nārada (`bv-7-9`) | 127 | 177 | 8 | 39 | 138 |
| Padumuttara, Sumedha and Sujāta (`bv-10-12`) | 134 | 178 | 8 | 33 | 151 |
| Piyadassī, Atthadassī and Dhammadassī (`bv-13-15`) | 114 | 157 | 8 | 32 | 125 |
| Siddhattha, Tissa and Phussa (`bv-16-18`) | 112 | 155 | 8 | 32 | 110 |
| Vipassī, Sikhī and Vessabhū (`bv-19-21`) | 123 | 193 | 8 | 59 | 135 |
| Kakusandha, Koṇāgamana and Kassapa (`bv-22-24`) | 131 | 210 | 11 | 65 | 136 |
| Gotama, Miscellany and Relic Distribution (`bv-closing`) | 55 | 89 | 8 | 23 | 56 |
| Cariyāpiṭaka (`cp`) | 350 | 544 | 8 | 151 | 322 |
| Jātaka (`jat`) | 150 | 373 | 10 | 63 | 208 |
| Dukanipāta (`jat-2`) | 206 | 424 | 11 | 107 | 207 |
| Tikanipāta (`jat-3`) | 150 | 253 | 10 | 43 | 146 |
| Catukkanipāta (`jat-4`) | 200 | 337 | 11 | 76 | 193 |
| Pañcakanipāta (`jat-5`) | 140 | 229 | 11 | 53 | 160 |
| Chakkanipāta (`jat-6`) | 140 | 218 | 13 | 45 | 134 |
| Sattanipāta (`jat-7`) | 159 | 249 | 15 | 54 | 188 |
| Aṭṭhakanipāta (`jat-8`) | 95 | 164 | 12 | 47 | 86 |
| Navakanipāta (`jat-9`) | 113 | 201 | 11 | 65 | 140 |
| Dasakanipāta (`jat-10`) | 177 | 319 | 12 | 114 | 259 |
| Ekādasakanipāta (`jat-11`) | 118 | 193 | 11 | 55 | 128 |
| Dvādasakanipāta (`jat-12`) | 132 | 218 | 11 | 65 | 138 |
| Terasakanipāta (`jat-13`) | 151 | 230 | 11 | 58 | 162 |
| Pakiṇṇakanipāta (`jat-14`) | 285 | 431 | 14 | 119 | 263 |
| Vīsatinipāta (`jat-15`) | 384 | 626 | 14 | 214 | 496 |
| Tiṃsatinipāta (`jat-16`) | 368 | 551 | 12 | 161 | 408 |
| Cattāḷīsanipāta (`jat-17`) | 245 | 400 | 18 | 132 | 272 |
| Paññāsanipāta (`jat-18`) | 182 | 320 | 16 | 119 | 199 |
| Saṭṭhinipāta (`jat-19`) | 133 | 202 | 11 | 56 | 102 |
| Sattatinipāta (`jat-20`) | 184 | 257 | 13 | 58 | 158 |
| Asītinipāta · stories 1–3 (`jat-21`) | 289 | 394 | 9 | 93 | 291 |
| Asītinipāta · stories 4–5 (`jat-21-closing`) | 227 | 361 | 11 | 121 | 290 |
| Mahānipāta · Mūgapakkha (`jat-22`) | 122 | 160 | 8 | 29 | 83 |
| Mahānipāta · Mahājanaka (`jat-22-2`) | 151 | 184 | 9 | 23 | 118 |
| Mahānipāta · Sāma (`jat-22-3`) | 125 | 182 | 11 | 45 | 110 |
| Mahānipāta · Nimī (`jat-22-4`) | 165 | 307 | 14 | 127 | 166 |
| Mahānipāta · Khaṇḍahāla (`jat-22-5`) | 170 | 211 | 10 | 30 | 102 |
| Mahānipāta · Bhūridatta (`jat-22-6`) | 199 | 239 | 9 | 30 | 216 |
| Mahānipāta · Mahānāradakassapa (`jat-22-7`) | 191 | 297 | 10 | 95 | 195 |
| Mahānipāta · Vidhura (`jat-22-8`) | 321 | 431 | 13 | 96 | 347 |
| Mahānipāta · Ummagga (`jat-22-9`) | 310 | 449 | 10 | 128 | 330 |
| Mahānipāta · Vessantara (`jat-22-10`) | 781 | 933 | 11 | 140 | 635 |
| Mahāniddesa (`mnd`) | 69 | 254 | 22 | 157 | 163 |
| Guhaṭṭhakasuttaniddesa (`mnd-2`) | 114 | 461 | 29 | 310 | 288 |
| Duṭṭhaṭṭhakasuttaniddesa (`mnd-3`) | 45 | 237 | 29 | 155 | 177 |
| Suddhaṭṭhakasuttaniddesa (`mnd-4`) | 59 | 227 | 30 | 130 | 150 |
| Paramaṭṭhakasuttaniddesa (`mnd-5`) | 40 | 132 | 10 | 74 | 114 |
| Jarāsuttaniddesa (`mnd-6`) | 80 | 231 | 15 | 126 | 153 |
| Tissametteyyasuttaniddesa (`mnd-7`) | 58 | 199 | 14 | 117 | 143 |
| Pasūrasuttaniddesa (`mnd-8`) | 60 | 164 | 14 | 79 | 90 |
| Māgaṇḍiyasuttaniddesa (`mnd-9`) | 77 | 262 | 14 | 158 | 184 |
| Purābhedasuttaniddesa (`mnd-10`) | 105 | 399 | 12 | 268 | 290 |
| Kalahavivādasuttaniddesa (`mnd-11`) | 91 | 270 | 15 | 148 | 241 |
| Cūḷaviyūhasuttaniddesa (`mnd-12`) | 82 | 169 | 13 | 57 | 157 |
| Mahāviyūhasuttaniddesa (`mnd-13`) | 119 | 346 | 15 | 192 | 324 |
| Tuvaṭakasuttaniddesa (`mnd-14`) | 187 | 663 | 15 | 441 | 433 |
| Attadaṇḍasuttaniddesa (`mnd-15`) | 154 | 528 | 14 | 340 | 300 |
| Sāriputtasuttaniddesa (`mnd-16`) | 211 | 783 | 22 | 529 | 572 |
| Cūḷaniddesa (`nc`) | 170 | 369 | 14 | 166 | 353 |
| Ajitasuttaniddesa (`nc-1`) | 77 | 332 | 16 | 231 | 182 |
| Tissametteyyasuttaniddesa (`nc-2`) | 23 | 109 | 14 | 69 | 63 |
| Puṇṇakasuttaniddesa (`nc-3`) | 55 | 198 | 16 | 121 | 121 |

</details>

<!-- END GENERATED VERIFICATION STATS -->

## Historical six-book checkpoint (earlier Theragāthā scope; not current statistics)

See the [current verifier output](graph/verification_report.json) and the [ingestion queue](docs/INGESTION_QUEUE.json) for live release scope and later additions.

| Collection | Indexed texts | Exact bilingual receipts | Verified links | Semantic claim receipts |
|---|---|---:|---:|---:|
| Dhammapada | 423 numbered verses | 423 | 999 | 75 |
| Udāna | 80 suttas | 618 | 1,332 | 27 |
| Itivuttaka | 112 suttas | 815 | 1,632 | 31 |
| Sutta Nipāta · Uragavagga (Sn 1 only) | 12 suttas | 262 | 473 | 9 |
| Sutta Nipāta · Cūḷavagga (Sn 2) | 14 suttas | 205 | 406 | 1 |
| Sutta Nipāta · Mahāvagga (Sn 3) | 12 suttas | 459 | 871 | 18 |
| Sutta Nipāta · Aṭṭhakavagga (Sn 4) | 16 suttas | 210 | 371 | 10 |
| Sutta Nipāta · Pārāyanavagga (Sn 5) | 16 dialogues plus 3 framing units | 171 | 352 | 13 |
| Khuddakapāṭha | 9 texts | 96 | 188 | 11 |
| Theragāthā · Ekakanipāta (One-Verse Chapter only) | 120 poems | 240 | 489 | 10 |
| Theragāthā · Dukanipāta (Two-Verse Chapter only) | 49 poems | 146 | 280 | 3 |
| Theragāthā · Tikanipāta (Three-Verse Chapter only) | 16 poems | 64 | 135 | 9 |
| Theragāthā · Catukkanipāta (Four-Verse Chapter only) | 12 poems | 59 | 110 | 6 |
| Theragāthā · Pañcakanipāta (Five-Verse Chapter only) | 12 poems | 72 | 127 | 4 |
| Theragāthā · Chakkanipāta (Six-Verse Chapter only) | 14 poems | 98 | 190 | 9 |
| Theragāthā · Sattakanipāta (Seven-Verse Chapter only) | 5 poems | 40 | 69 | 1 |
| Theragāthā · Aṭṭhakanipāta (Eight-Verse Chapter only) | 3 poems | 27 | 54 | 1 |
| Theragāthā · Navakanipāta (Nine-Verse Chapter only) | 1 poem | 10 | 35 | 3 |
| Theragāthā · Dasakanipāta (Ten-Verse Chapter only) | 7 poems | 77 | 138 | 4 |
| Theragāthā · Ekādasanipāta | 1 poem | 12 | 23 | 2 |
| Theragāthā · Dvādasakanipāta | 2 poems | 24 | 47 | 4 |
| Theragāthā · Terasanipāta | 1 poem | 14 | 36 | 4 |
| **Total** | | **4,142** | **8,357** | **255** |

Udāna, Itivuttaka and Sutta Nipāta receipt counts are aligned records, not verse counts. Sn 1 preserves 223 numbered verse pairs and 39 prose pairs. Sn 2 preserves all 183 numbered Pāli verses in 180 aligned gāthā receipts plus 25 prose receipts. Three Sinhala translations each cover two consecutive Pāli verses (301–302, 306–307, 316–317); each is kept once. Sn 3 preserves 363 numbered verse pairs and 96 prose pairs; both unnumbered end summaries are excluded. Sn 4 preserves 210 numbered verse pairs; 15 Sinhala-only speaker labels and one unnumbered summary are not separate receipts. Sn 5 preserves all 175 numbered Pāli verses in 170 verse receipts plus one prose receipt. Four Sinhala paragraphs each cover a printed range (1010–1012, 1141–1142, 1143–1144, 1145–1146) and are never split or duplicated. Khuddakapāṭha preserves all 67 numbered Pāli verses in 65 bilingual verse receipts, plus 31 prose pairs. Tirokuḍḍa 3–5 shares one Sinhala paragraph; two Sinhala-only speaker labels are not separate receipts. Parallels such as the Blessings discourse have their own native citations, not independent attestations of the same composition. Semantic links are a subset of verified links. The first Theragāthā nipāta indexes 120 numbered poems and 120 paired attributions; Subhūti’s verse includes two distinct printed Sinhala renderings in the same receipt. The second nipāta indexes 98 numbered verses in 97 bilingual verse receipts, plus 49 attributions; its printed Sinhala translation of Sabbamitta’s verses 149–150 remains a single paragraph. The third nipāta indexes 48 individually aligned verses and 16 attributions, excluding its unnumbered recapitulation. The fourth nipāta indexes 48 numbered Pāli verses in 47 aligned verse receipts, plus 12 attributions. Rāhula’s verses 295–296 share one printed Sinhala paragraph. The unnumbered recapitulation is excluded; its stated totals differ from the numbered entries. The fifth nipāta indexes 60 numbered verses and 12 paired attributions. Its Girimānanda opening has a native BJT locator but no CST crosswalk row; the Sinhala rendering’s printed ellipses remain intact. The sixth nipāta indexes 84 numbered verse pairs and 14 paired attributions. All 14 poem starts match the pinned crosswalk; the unnumbered recapitulation is excluded. The seventh nipāta indexes 35 numbered verse pairs and five paired attributions. All five poem starts match the pinned crosswalk; the unnumbered recapitulation is excluded. The eighth nipāta indexes 24 numbered verse pairs and three paired attributions. All three poem starts match the pinned crosswalk; the unnumbered recapitulation is excluded. The ninth nipāta indexes Bhūta’s nine numbered verse pairs and one paired attribution; the poem start matches the pinned crosswalk and the unnumbered recapitulation is excluded. The tenth nipāta indexes 70 numbered verse pairs and seven paired attributions. Every poem start matches the pinned crosswalk. The final unnumbered recapitulation of this physical source file is excluded. Chapters 11–13 use the second pinned Theragāthā physical file. They add 50 aligned receipts, including Sunīta’s verses 627–629 as one range with three original rows per language. Later Theragāthā nipātas are not yet indexed. The report covers **67** cross-text hubs and **20** across all six indexed canonical texts. Sutta Nipāta and Theragāthā chapters are transport shards, not separate books. Examples from the original three collections:

Appamāda (`appamada`), Citta (`citta`), Dukkha (`dukkha`), Jarā (`jara`), Kamma (`kamma`), Maraṇa (`marana`), Mettā (`metta`), Nibbāna (`nibbana`), Paññā (`panna`), Sati (`sati`), Sīla (`sila`), Sukha (`sukha`), Taṇhā (`tanha`).

These are shared indexed concepts, not claims that every occurrence has the same meaning. See the [verification report](graph/verification_report.json) for per-collection receipts and editorial scope.

Use ASCII entity IDs in links and MCP calls (for example, `jati` for jāti, birth). Sinhala-script Pāli display labels remain intact. Editorial labels name a graph concept; always open the cited passage for the actual wording.

## Book packs and ontology

Each manifest in [`packs/`](packs/) declares the collection's source pin and parser layout. The shared pipeline reconstructs receipt IDs and replays the bilingual verifier before exporting any edge. Layout adapters normalize the differences between numbered verses and prose segments; they do not define a weaker evidence gate for any book.

The verification report distinguishes canonical concepts and figures from contextual phrase nodes. The Canonical Graph starts with canonical hubs; enable contextual phrases to see narrower analytic nodes. Search and cited paths retain contextual evidence behind explicit interaction. Editorial scope and conditions are metadata, not verbatim passage text or new evidence.

Candidate counts are reported by collection, with the number of receipt–entity pairs searched and the same bilingual, Pāli-only and Sinhala-only candidate classifications. Quarantine counts include uncertainty, not errors in the BJT. The report records the common-matcher target list and per-collection probe counts for comparison. Candidate yield is not recall or precision; measuring those would require a separately labelled reference set.

The expanded headword inventory preserves existing IDs for consciousness, name-and-form, six sense bases, clinging, energy and ill will; four new IDs cover form (rūpa), perception/recognition (saññā), equanimity and sensual desire as a hindrance (kāmacchanda). The stricter matcher uses only reviewed exact full tokens in both languages. It keeps uncertain lexical senses quarantined and avoids equating a Sinhala-only gloss with a Pāli headword. The verification report's `ontology_headword_coverage` includes zero-attestation packs. See [scope and anchors](docs/ONTOLOGY_HEADWORD_EXPANSION.md).

For the four-step contributor workflow, see [Adding a collection](docs/ADDING_A_COLLECTION.md).

## Generate the verified graph

Use Python 3.10+ (no third-party Python packages). Run from the repository root:

```sh
python scripts/ingest_bjt.py --fetch
python scripts/extract_graph.py
python scripts/verify_graph.py
python scripts/sync_docs.py
python -m unittest discover -s tests -v
```

Alternatively, put the source files pinned by the current manifests in `packs/` in `data/raw/` and omit `--fetch`. The verifier rebuilds the normalized index from the pinned, SHA-256-checked files before checking receipts.

| Path | Purpose |
|---|---|
| `data/raw/` | Local pinned BJT source and upstream anchors |
| `data/processed/verses.json` | Canonical verse and sutta/segment IDs with aligned original text |
| `graph/verified_graph.json` | Only verified edges, connected nodes and the data required for receipts |
| `graph/needs_review.json` | Quarantine; not loaded by the viewer |
| [`graph/verification_report.json`](graph/verification_report.json) | Generated audit and research index, without verbatim verse text |
| `web/` | Local Vite / React / 3d-force-graph explorer |
| `mcp/` | Local stdio and public Streamable HTTP read-only MCP |

## Use the report for research

[Read the current machine-readable verification report](graph/verification_report.json). The `research_context` section records the source edition and pinned inputs, how to interpret each evidence class, a citation index of the verified semantic readings, and cross-text hubs with per-collection counts and example receipts. Use the receipt ID to open both primary-source links or call `get_verse_receipt` via MCP. Public MCP returns IDs and links; local MCP returns the bilingual text. The report does not substitute for reading a passage, and a graph path is not a doctrinal inference.

Regenerate the report and run `python scripts/sync_docs.py` with every change to sources, ingestion or graph rules, then commit the generated statistics. CI runs `python scripts/sync_docs.py --check` and refuses drift. This updates only `current_candidate` in the queue, leaving its published-release counts, deployment identities, completion dates and statuses intact. Run `git diff --exit-code -- graph/verification_report.json` to check that the committed report is current. Builds stay pinned to reviewed source revisions rather than silently accepting upstream edits.

## Grounding checks

[The MCP grounding suite](evals/) checks multilingual search, scope refusals, exact source receipts and directed paths through the official MCP client: `python scripts/run_evals.py` after installing MCP dependencies and generating the graph. CI regenerates the pinned report, tests the pipeline, runs the MCP and grounding checks, and builds the web app.

## Run the explorer locally

Use Node.js 24+ and npm. Generate the graph first, then from the repository root:

```sh
cd web
npm ci
npm run dev
```

Open http://127.0.0.1:5173 (or the port printed by Vite). To verify the viewer build, run `npm test` and `npm run build`, then `npm run preview` to serve it locally (default port 4173). The build generates a compact core and quote-free collection assets from the local graph into `web/public/data/`; production copies those generated assets into `web/dist/data/`. Local web receipts use the same checked upstream source as the public site. For an offline bilingual receipt, use the local MCP server or private shard export described in the [collection checklist](docs/ADDING_A_COLLECTION.md). English is the first-visit default; saved language preferences and explicit `?lang=en`, `?lang=si` or `?lang=pi` overrides are honored. Sinhala displays the translation first; English and Pāli show the Pāli source first. Pāli uses Sinhala-script labels and compact reader controls. Search is available from the centered command field, `/` or `⌘K` (Ctrl+K on Windows/Linux). Results are grouped into concepts, suttas, passages and guided readings. Select a concept or citation to open the drawer; page through verified passages without adding verse nodes to the scene. The optional 3D passage lens is limited to one focus and one collection. The Sutta Path semantic-first option prefers routes with fewer non-semantic links, then fewer total hops. Each hop keeps both source links and reads the pinned bilingual text in the browser when requested. A path is for exploring related citations, not a logical proof or necessarily a chain of causes.

## Explore and share

- Select a node to focus the camera, label its visible one-hop neighbors and read the highlighted relation pills. The **Connected concepts** panel lists verified one-hop concept links by their recorded direction, with a selectable receipt for each. On a cross-text hub, compare the three collection tabs and follow the original BJT Pāli and Sinhala links. Conditions and reading notes are editorial metadata, not additional source text.
- In Canonical Graph, **Show all canonical labels** reveals all attested canonical entities in the active collection and requests their labels. When you open a local 3D passage lens, zoom or select a node to reveal its labels; the layout finds alternate positions before leaving a crowded label out. All the verified concept connections remain available in the inspector. Node and relation labels switch between Sinhala, Pāli and English; the Pāli relation pills are short interface glosses, not source quotations.
- Try one of the five **Guided Journeys**. Dependent Origination follows verified assertions in Udāna 1.1. The thematic journeys group separate receipts; their sequence is not a new causal claim.
- Share the address bar to preserve a selected node, Sutta Path, view, collection and language. For example: [Nibbāna](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/?node=nibbana) or [the craving–suffering path](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/?from=tanha&to=dukkha).
- Use the floating camera controls to zoom, fit the graph or pause rotation. Use **A−**, **A**, **A+** to change reading size on this browser. **/** focuses search and **Esc** closes the inspector. Guided journeys and computed paths show the original receipt links for each step. Reduced-motion preferences disable automatic rotation and animation.

## Connect the read-only MCP server

Generate the local graph, then install the MCP dependencies:

```sh
npm --prefix mcp ci
npm --prefix mcp test
```

Replace the file path below with the absolute path to your checkout:

```sh
codex mcp add tipitaka -- node "/absolute/path/to/tipitaka-knowledge-grap/mcp/server.mjs"
claude mcp add --transport stdio --scope user tipitaka -- node "/absolute/path/to/tipitaka-knowledge-grap/mcp/server.mjs"
```

Run only the command for your client. The server reads the local verified graph over stdio; it does not expose a network service or use the public Site as a source. The four tools search concepts, return verse or segment receipts, find a shortest verified path, and compare a concept across indexed texts. For Windows paths, examples and how to run a real-graph protocol test, see [MCP setup](mcp/README.md).

## Connect to the public read-only MCP endpoint

Choose **Connect Your AI (MCP)** in the live explorer, or run the one-line command for your client below. Use the remote server if you want verified graph results without cloning the repo. It returns citation IDs and Tipitaka.lk links, not copied bilingual text. For exact verbatim receipts in the MCP tool output, use the local stdio server above.

```sh
codex mcp add tipitaka-public --url https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp
claude mcp add --transport http --scope user tipitaka-public https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp
```

Use Streamable HTTP, not the legacy SSE transport. The endpoint is public and stateless with no account required. All four tools accept a collection and a limit (10 by default, at most 50). Directed paths follow asserted semantic predicates only; a browsing path may travel backwards without reversing the predicate. An empty result identifies the indexed collections and does not establish that a text or concept is absent from the Tipiṭaka. The Site viewer reads the original source directly for inline quotations. See [MCP setup and deployment](mcp/README.md) or the client docs for [Codex](https://developers.openai.com/learn/docs-mcp) and [Claude Code](https://code.claude.com/docs/en/mcp).

[Post-growth health audit and reproducible quarantine diagnostics](docs/POST_GROWTH_HEALTH_AUDIT.md).

[Comparison dossier: progressive chapter disclosure, measured model parity and bilingual quality](docs/COMPARISON_DOSSIER_REVIEW.md).

## What “verified” means

Every accepted connection cites an exact indexed verse or segment and verifies verbatim Pāli and Sinhala from the pinned source rows; genuine range receipts preserve their full extent. Bilingual lexicon rules accommodate curated stems, inflections and equivalents without rewriting the receipt. A mention attests a term, not a doctrinal relationship. Only reviewed compound forms and context-checked Classical Sinhala equivalents can extend the matcher. Semantic relations are narrower and require verse-specific rules for the relationship itself. Ambiguity stays in the review file.

The 26 Dhammapada chapters use BJT structure for membership. Dhp 320–333 are absent from the upstream crosswalk, so their chapter range uses a labelled local fallback based on the numbered BJT source rows; native BJT citation locations remain authentic. No upstream CST coordinate is invented. The report counts fallback use separately. Udāna 6.5 and 6.6 likewise use marked native BJT heading fallbacks. The Udāna receipt ID suffix (such as `ud1.1#s02`) identifies an aligned source segment, not a newly asserted canonical verse number. The same distinction applies to Itivuttaka segment IDs such as `iti1#s01` and Uragavagga IDs such as `snp1.8#s08` (printed BJT verse 150, not verse 8). Uragavagga receipts use the native bilingual headings and exact row anchors; four CST links that land in the preceding sutta are logged and not used to infer boundaries. Sn 2 likewise uses its native heading sequence, rejects four mismatched CST rows and declares an explicit reference prefix for its physical shard. Sn 3 uses its own native bilingual anchors and rejects three CST rows pointing outside their named suttas; the BJT Nālaka receipt `snp3.11#s05` is printed verse 686. See the [three-text audit](docs/pipeline-v6.md).

## Data attribution and redistribution

The web app self-hosts Noto Sans Sinhala and Cormorant Garamond under the included [font licences](web/public/licenses/).

Source: [Tipitaka.lk / Path Nirvana Foundation, Buddha Jayanthi Tripitaka](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486), pinned `public/static/text/kn-dhp.json`, `public/static/text/kn-ud.json`, `public/static/text/kn-iti.json`, `public/static/text/kn-snp.json`, `public/static/text/kn-snp-2.json`, `public/static/text/kn-snp-3.json` and `dev/cst-map/anchors.tsv`. The upstream [licence notice](https://github.com/pathnirvana/tipitaka.lk/blob/0e53332d94648a5a9a57c2cf54fa3dfd22556486/LICENSE.md) applies CC BY-ND to the BJT Pāli text, not the Sinhala translation. Raw files and generated quote-bearing files stay local, excluded from Git. Do not deploy or redistribute them without checking permission.

## Publishing the split graph

The viewer reads its versioned collection and journey configuration from the core manifest, not React constants. A matching `build_id` and `schema_version` are required before a shard can merge; a version mismatch offers a reload. Exact upstream BJT source bytes are stored in browser IndexedDB, with per-source byte limits and cache keys based on SHA-256 and rechecked before use. If storage is unavailable, the reader still loads the source normally. Romanized Pāli labels are a search aid, never expanded verification rules. Dependent Origination is discoverable as a guided topic rather than a fabricated entity.

The public Worker handles UI and request routing and pins the exact bytes of every graph file by digest. Both startup roots contain stable entity catalogues, collection manifests and coverage summaries only; neither embeds verse rows, sutta/chapter catalogues, semantic adjacency or citation examples. The viewer lazily opens a book's existing `data/titles/<pack>.json` lightweight heading/semantic overview, then `data/collections/<pack>.json` for actual verse and lexical records. The public MCP searches the multilingual entity catalogue from `mcp_core_index.json`; scoped tools load only the requested `mcp_collections/<pack>.json`. Unscoped comparison and paths fetch exact incident-edge data through fixed, hash-addressed adjacency partitions, without fetching every physical book. All these public assets are **quote-free**. The old `/graph/verified_graph.json` HTTP route is retired; local stdio still reads its private verified graph.

```sh
npm --prefix web run build
TIPITAKA_GRAPH_ASSET_DIR="$PWD/out/graph-assets" \
  node mcp/build-worker.mjs web/dist out/worker.mjs graph/verified_graph.json --assets-only

# Publish the staged files to an immutable version first. For GitHub, use the
# full commit SHA of the quote-free asset branch, not a moving branch URL.
TIPITAKA_GRAPH_ASSET_DIR="$PWD/out/graph-assets" \
TIPITAKA_GRAPH_ASSET_BASE="https://raw.githubusercontent.com/OWNER/REPO/FULL_COMMIT_SHA/" \
  node mcp/build-worker.mjs web/dist out/worker.mjs graph/verified_graph.json
node scripts/check-worker-budget.mjs out/worker.mjs
```

CI enforces unchanged raw and gzip ceilings plus at least 30% compressed root headroom. The deterministic `scripts/sync_docs.py --check` gate rejects stale report-derived statistics. Run `python scripts/sync_docs.py` after verification. The isolated `node --expose-gc --max-old-space-size=4096 scripts/benchmark-core-growth.mjs` benchmark exercises 1×/2×/5×/10× receipt and claim growth without writing production data; the CI quick fixture protects the invariants. Asset bodies do not count toward Worker bundle budgets. See [scalability sprint results](docs/SCALABILITY_SPRINT.md) and the [ongoing engineering rotation](docs/ENGINEERING_ROTATION.json). A larger corpus still needs cold-fetch, memory, latency and availability measurements; per-book files can be split further if those measurements require it. Optional receipt-range fields and the 1:N alignment rules are in [the pack guide](packs/README.md). The verification report includes a non-blocking canonical/contextual balance warning.

### Sixth ontology candidate (131 headwords)

[Review and receipt scope](docs/ONTOLOGY_131_REVIEW.md): nine stable new IDs and three existing phrase promotions, 90 exact paired mentions and five reviewed semantic claims. All prior edges and 13,662 receipt anchors unchanged. Candidate statistics are separate from the verified public v122 release until all gates pass.
