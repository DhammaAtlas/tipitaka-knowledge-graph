# Tipiṭaka Cosmos: architecture snapshot

**Historical architecture reference:** [`84b94c1`](https://github.com/chamarairesh1982/tipitaka-knowledge-grap/commit/84b94c1bd5bf7dec2888150554ae6fd6c1a838ef), public Site v13, 20 Dec 2026. **Historical scope:** Dhammapada (Dhp), Udāna (Ud), Itivuttaka (Iti) in the Buddha Jayanthi Tipiṭaka (BJT). “Verified” means a deterministic receipt and rule check, not a claim that every editorial reading is uniquely correct.

## 1. Repo Map & Tech Stack

```text
packs/                      # source pin, book manifests, ontology tiers, editorial conditions
scripts/
  ingest_bjt.py             # fetch/hash, normalize three layouts into one corpus
  extract_graph.py          # structural, lexical and reviewed semantic candidates
  verify_graph.py           # pass/quarantine; report_context.py + integrity_audit.py
  sync_docs.py              # deterministic documentation/queue candidate statistics
  shard-web-graph.mjs       # public web projection, private opt-in receipt export
  run_evals.py              # oracle over actual MCP calls
data/
  raw/                     # pinned source JSON and anchors.tsv; not checked in
  processed/verses.json    # normalized bilingual corpus; generated, ignored
graph/
  *_semantic_*.tsv         # reviewed editorial labels/rules
  verification_report.json # tracked, quote-free audit; other graph JSON is generated
web/
  src/                     # UI, shard loader, Three.js scene, localized inspector
  public/data/             # generated core_graph.json + collections/*.json
mcp/                       # SDK tools/index, stdio transport, Worker HTTP transport/build
evals/golden_queries.json  # protocol-level grounding contract
tests/                     # pipeline, schema, integrity and sharding tests
docs/ADDING_A_COLLECTION.md
.github/workflows/ci.yml
```

- **Pipeline:** Python 3.10+ (stdlib only); CI runs Python 3.12.
- **Web:** Node 24 in CI; React 19.3.1, Vite 8.4.4, Three.js 0.187.0, 3d-force-graph 1.81.2, local Noto Sans Sinhala and Cormorant Garamond.
- **MCP/hosting:** Node ≥20 for stdio; `@modelcontextprotocol/sdk` 1.32.3, Zod 3.25.76, esbuild 0.25.12. ChatGPT Sites publishes a Cloudflare Worker; no database, embedding store or LLM is needed at runtime.

## 2. Data & Pack Schemas

These are exact objects (formatting only). `name_pali` uses Sinhala script. `node_tier` applies to entity types, not structural types such as Verse or Vagga.

**Pack** (`packs/dhp.json`):

```json
{
  "id": "dhp",
  "order": 0,
  "label": "Dhammapada",
  "filename": "kn-dhp",
  "source": {
    "path": "public/static/text/kn-dhp.json",
    "sha256": "15e297bf4fc14a4cba32cb330acd55caaa2844b1f6520162a9a352cc34ff97b2"
  },
  "index_key": null,
  "record_key": "verses",
  "record_kind": "verse",
  "adapter": "dhp"
}
```

**Canonical entity** (`verified_graph.json`):

```json
{
  "id": "nibbana",
  "type": "Concept",
  "name_pali": "නිබ්බාණ",
  "name_sinhala": "නිවන්",
  "name_en": "Nibbāna",
  "description": "BJT pilot concept",
  "node_tier": "canonical"
}
```

**Contextual phrase** (`verified_graph.json`):

```json
{
  "id": "good_speech_without_practice",
  "type": "Concept",
  "name_pali": "සුභාසිතං අප්පටිපජ්ජතො",
  "name_sinhala": "පිළිපැදීමෙන් තොර සුභාෂිතය",
  "name_en": "Good Speech Without Practice",
  "description": "Verse-scoped analytic label with an editorial Pāli rendering; not a verbatim source quote",
  "node_tier": "contextual_phrase"
}
```

**Semantic edge** (public collection overview; editorial conditions are a scoped interpretation, not source words):

```json
{
  "source_id": "mind_tamed",
  "target_id": "sukha",
  "relation_type": "leads_to",
  "sutta_ref": "dhp35",
  "status": "verified",
  "editorial_scope": "The verse associates a tamed mind with happiness.",
  "editorial_conditions": [
    "The mind is tamed; the reading does not assert that any mental state brings happiness."
  ],
  "edge_index": 950
}
```

**Mention edge** (public Iti shard; it attests a term, not a relationship between two concepts):

```json
{
  "source_id": "iti44#s03",
  "target_id": "nibbana",
  "relation_type": "mentions",
  "sutta_ref": "iti44#s03",
  "status": "verified",
  "edge_index": 2910
}
```

**Bilingual receipt schema** (private normalized BJT segment): the private record stores the stable receipt ID, exact Pāli and Sinhala fields, parent sutta and chapter IDs, record type, native source page and entry, printed page, BJT anchor, and anchor-origin classification. Actual bilingual passage text is intentionally omitted from this public document; see the private verified graph after generating the pinned source corpus.

The private edge format also has both exact quote strings, and reviewed semantic edges carry their `evidence_gate`. Public edges exclude verbatim text. `edge_index` identifies export order, not a durable database key; use `(ref, source, predicate, target)` for edge identity.

## 3. Verification & Provenance Pipeline

**Inputs → candidates → verifier → graph/quarantine/report → public web/MCP.** [BJT source](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486) is commit-pinned. `packs/source.json` pins the CST crosswalk; each book manifest pins its source file and expected adapter. SHA-256 authenticates exact input bytes against the repository's pins, not historical authenticity.

Deterministic gates:

1. Validate book manifests, the allowed adapters and unique reference namespace. Hash inputs before parsing; rebuild the source index and require exact equality with the saved processed index. Layout-specific gates check filenames, bilingual page/row pairing, headings and numbering, valid native positions, crosswalk ranges/coverage and expected counts. Declared gaps/excluded summaries and one-sided rows are recorded; fallback BJT anchors are not invented CST offsets.
2. Recompute the entire expected node inventory: exact keys, known types, non-empty strings, ASCII unique IDs, no placeholder Pāli names, expected content/tier, no missing nodes. Candidate edges require an exact core schema, string fields and valid status enum. Ignore caller-supplied verdict/editorial fields when earning verification.
3. Quarantine repeat edge identities, unknown endpoints/refs and any receipt whose **full** Pāli/Sinhala strings differ from its indexed source row. `part_of` must match the exact verse→vagga, segment→sutta or first-segment-backed sutta→vagga rule.
4. `mentions` must start at the receipt ID, target a concept enabled in that book and pass **both** language checks. Semantic edges require an allowlisted, directed, receipt-specific rule: a reviewed bilingual fingerprint or an explicit Dhp rule with all required Pāli and Sinhala fragments. Reject unsupported predicates/endpoints and stale fingerprints. Rebuild editorial scope/conditions from reviewed rules; every condition must attach to a verified claim.
5. Require a non-empty verified graph; export only endpoints of approved edges and their exact anchors. The audit rejects isolated nodes, duplicate node/edge IDs (or implicit identities), missing endpoints, non-verified export edges, reversed asymmetric triples and same-receipt reversed duplicates for symmetric contrast. Verify both tiers and all three labels (export and catalog), matching pack/anchor/ref metadata, exact HTTPS Tipitaka.lk language URLs, and no missing/extra/repeated public semantic claim entries. Log weak components separately. CLI invalidates old export/report outputs before rechecking.
6. **CI** on push, pull request or manual run: rebuild from the pin, require zero tracked report diff, run Python verifier/schema tests, MCP protocol tests against the real generated graph, the checked-in golden eval suite, deterministic documentation drift checks, Vite build and frontend tests, sharding tests and Worker packaging. Packaging compares public shard bytes with a fresh projection and rejects non-verified or quote-bearing public input. CI uploads a quote-free eval summary.

**Lexical verification is not fuzzy search.** Normalize each language to NFC, remove joiners for comparison, split Sinhala-script tokens while retaining combining marks, match approved surface forms/stems and multi-token phrases, and use explicitly reviewed whole-token Pāli compounds or receipt-specific epithets. Each adapter has a vetted term inventory; loose legacy Dhp cues can nominate but cannot verify. MCP fuzzy lookup only finds entity labels; it cannot approve graph edges.

**Historical quarantine baseline (three-book checkpoint):** 2,238 candidates (Dhp 1,050, Ud 234, Iti 954): 2,237 missing a verified match in at least one language, one explicit bilingual semantic rule mismatch. This includes one-sided/ambiguous language matches and legacy hints, not necessarily errors in the source. Exact source text alone does not establish a mention or support a reading. The common matched-target probe is diagnostic; it is not a precision/recall benchmark.

## 4. Web UI & Scaling Architecture

The verified Jātaka Tiṃsatinipāta corpus is unchanged by the priority-zero refactor. See [measured before/after sizes and isolated growth benchmarks](SCALABILITY_SPRINT.md) for the current architecture rather than the historical three-book bundle measurements.

- **Data flow:** Startup `core_graph.json` contains stable entities, collection statistics/attestation summaries and immutable manifest only. No corpus headings, semantic edges or anchors. Existing `titles/<pack>.json` URLs carry a compact overview of exact headings and semantic edges with native locators. Full `collections/<pack>.json` contains every verified edge, heading, segment, verse and receipt metadata. Default Galaxy renders book/hub summaries; selected book, concept, guided journey, cross-book path or title search loads lightweight overview partitions on demand in bounded batches. Full Verses or explicit passage details load the corresponding complete collection. Root-derived counts and visual filaments are summaries, not extra graph evidence. Each scope uses the exact release ID and schema; the loader validates partition ownership, preserves stable edge identity and checks overlap consistency on promotion from overview to full shard. No 1:N split or quotation is generated by the browser. 
- **Receipt access:** The public shards contain no bilingual passages. The browser fetches the pinned original BJT book when first needed, checks hash, shape and native row alignment, and displays only the selected pair in memory. Both source links remain available. The optional local-only shard export can contain the exact pairs. Upstream reuse terms describe Pāli; they do not grant redistribution of Sinhala.
- **Scene:** Lazily load Three.js/force graph; Galaxy Cosmos (default), Concept Web and Full Verses with scoped/contextual views; gold shared hubs, real book portals, tilted armillary rings, weighted evidence-summary filaments, focus halos, dimmed unrelated nodes and directional/scope-aware receipt inspection. Camera fit/zoom/flight and reduced-motion support. Decorative stars/dust and heading/filament geometry are batched; immutable decorative CPU rasters are cached per document, while GPU textures remain renderer-owned and disposed. Atomically sample fresh label/fallback readiness in native CI without retrying invalid geometry. The existing physical framebuffer budget is unchanged; no universal FPS claim. Graph mixes semantic, lexical and structural links; a browsing path is not transitive entailment.
- **Labels and mobile:** Project world positions to screen. Rank focus/path/neighbor labels and gold edge midpoint badges ahead of bridge/default labels; use zoom level, measured text, stable alternative positions and collision/obstacle checks; hide labels that cannot fit. Responsive CSS grid, mobile inspector sheet, safe-area scroll padding, touch zoom and persistent reading size; WebGL failure falls back to search, receipts and paths. On large Full views, target render budget is 1,800 nodes/4,200 edges while retaining active selection/path data. This bounds rendering, not parsing, searching or download size.
- **Languages:** `en` first-visit default, with saved language and explicit URL override honored; `si` uses Sinhala chrome/labels and translation-first receipts, `pi` uses Sinhala-script Pāli labels and Pāli-first receipts. Scripture quotations are not translated by the UI. URL state preserves language, view, collection, selected node/path or guided journey.

## 5. MCP Server & Grounding Evals

Public endpoint: [`/api/mcp`](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp) on the Site. Stateless Streamable HTTP with JSON POST responses; no GET/SSE stream, no secret, no writes, default-deny browser Origin, single JSON-RPC messages, 16 KiB input and 64 KiB tool-result JSON limit. Local stdio exposes the same tools, but may return the exact protected bilingual text. Remote returns traceable links, not quotes. The small public MCP root has canonical/contextual entity labels/aliases, exact compact collection-membership bitmaps and the route manifest. Physical MCP shards carry complete scoped indexes. Sixteen hash-addressed incident adjacency partitions use lossless tuples and allow global comparison and directed/browsing path traversal without loading every physical book. Every partition is versioned and native receipts are validated; hashes are indexes, never evidence.

All tool strings are trimmed, nonempty, max 120 characters. All tools accept optional `collection` (single ID/label or All) and `limit` integer 1–50, default 10.

| Tool | Other input parameters | Grounded behavior |
|---|---|---|
| `search_concepts` | `query` required | Ranked multilingual labels/aliases, then bounded typo matching |
| `get_verse_receipt` | `ref` required | Exact verse/segment; a sutta ID returns a limited list of segment IDs |
| `find_sutta_path` | `from_concept`, `to_concept` required; `directed` optional boolean | BFS shortest route; directed excludes structural/mention links and never reverses assertions; browsing preserves direction metadata |
| `compare_concept_across_texts` | `concept_id` required | Verified relation counts, distinct receipts and bounded source-linked examples by book |

**Live response** to `get_verse_receipt({"ref":"iti44#s03","collection":"iti"})` (decoded JSON payload inside the MCP text content):

```json
{
  "ref": "iti44#s03",
  "collection": "iti",
  "sutta_id": "iti44",
  "kind": "segment",
  "source_pali": "https://tipitaka.lk/kn-iti/25-4/pali",
  "source_sinhala": "https://tipitaka.lk/kn-iti/25-4/sinh"
}
```

Historical three-book gold suite: **5 compare, 4 search, 5 empty/scope, 5 path, 5 receipt, 1 segment-list**. Checks shared/one-book concepts, cross-script aliases and typos, unsupported books and wrong scopes, no reversed assertions in directed mode, browsing direction, hop truncation, native fallback anchors, exact bilingual local text vs. no public quotes, and exact receipt refs plus both source URLs (63 receipt occurrences). Historical result: 25/25 locally and over live HTTP. No exhaustive alias ambiguity, multi-edition/parallel-text mapping, split/merged translation alignment, or large-graph concurrency/latency evals.

## 6. Current Metrics & Known Limitations

<!-- BEGIN GENERATED VERIFICATION STATS -->

Generated from the current verifier output by `python scripts/sync_docs.py`. These are **candidate** counts, not a deployment claim. The independently recorded public release remains in [`latest_release`](INGESTION_QUEUE.json).

| Metric | Current verified candidate |
|---|---:|
| Canonical books (partial scope is possible) | 14 |
| Physical collection shards | 112 |
| Verified connected nodes | 19,914 |
| Verified edges | 35,379 |
| Structural edges | 19,316 |
| Lexical mentions | 14,601 |
| Semantic claim receipts | 1,462 |
| Distinct directed semantic triples | 879 |
| Distinct semantic supporting receipts | 1,080 |
| Exact bilingual receipts | 17,692 |
| Quarantined candidates | 25,300 |
| Canonical entities | 281 |
| Contextual phrases | 82 |
| Cross-text hubs | 258 |
| Hubs in all indexed canonical books | 11 |
| Hubs in all indexed physical collections | 0 |
| Isolated exported nodes | 0 |
| Integrity audit | Passed |

<!-- END GENERATED VERIFICATION STATS -->

[Full integrity report](../graph/verification_report.json). These counts come from the generated report, not a hand-maintained release total. The earlier three-book checkpoint and architecture measurements above are preserved as historical comparisons. Publication still requires every independent test, CI and live-deployment gate.

**Before 50,000+ real nodes:**

1. **Alignment first.** Book manifests do not make layouts interchangeable. Add Sutta Nipāta tests for Sinhala translations spanning multiple Pāli verses, prose and sparse crosswalks; preserve range receipts rather than inventing one-to-one translations. Dīgha, Majjhima and Saṃyutta need layout and reference coverage fixtures. Generalize frontend scopes, source locator/hash checks and journeys currently keyed to the existing collections. See the [four-step checklist](ADDING_A_COLLECTION.md).
2. **Measure and bound expensive paths.** Isolated 2×/5×/10× benchmarks separately demonstrate that passage and semantic growth do not enlarge startup cores when the catalogue is fixed. Physical collection manifests still scale with the number of packs; full collection and adjacency partitions must be split before the 32 MiB immutable asset bound. Cross-book title search and full view still retain data in browser memory; track slow mobile latency and memory and add incremental or worker-side search as needed.
3. **Monitor external partition serving.** The Worker ships only UI and immutable asset digest metadata. Profile cold fetches, cache churn, response latency and provider limits under concurrency; do not raise byte ceilings to hide growth. All public indexes are source-free, immutable and release/version checked. The 30% root headroom gate catches regressions.
4. **Measure grounding quality separately from deterministic validity.** Review false-positive stems, one-sided variants and sense-specific epithets with bilingual gold sets per book. Expand negative, morphology, alignment and edition-change cases. Keep editorial inference separate from primary text; do not connect genuine weak components just to improve a graph metric.

## Current verified release · v112 (23 Dec 2026)

Current deployed corpus includes Asītinipāta closing as its 80th physical pack (two exact native stories,227 bilingual receipts); 23,763 verified links,927 scoped semantic claims,95 canonical concepts,13,099 receipts,118 cross-text hubs and12 canonical books. Release manifest `1679529d26e4dfe9d311aa2810570fa727c42dfc18f33165aa2ef283c2effb19`, immutable asset tree `55a1a4da2317ab014f776ba7edaad1f1340c6a96`. Web19,024, MCP11,830, Worker881,628 gzip bytes; all staged assets and deployed JS/CSS exact, both HTML normalized exact,289/289 local/live MCP checks with787 receipt occurrences. Exact native main CI passed; public browser evidence remains limited to the observed renderer. This is a current release note, not a rewrite of the historical v13 architecture reference. The generated candidate statistics continue to be derived from the quote-free report.

## Current verified ontology release · v113 (23 Dec 2026)

Ontology coverage increases to107 canonical headwords (85 contextual phrases), while retaining all80 existing physical packs/13,099 exact bilingual receipts. 23,843 verified links,931 scoped semantic claims,129 cross-text hubs,12 canonical books. The corpus queue remains unchanged (last corpus v112). Immutable asset tree `a5169f71b4c3ffc36c7813c47ab2ee437694a1a4`, manifest `86c25fee643df7db8cf9783eef09ce2bbb028b2d08313500a0339e031415fc2e`; Web19,489, MCP12,359, Worker882,530 gzip. 292/292 local/live MCP checks with788 occurrences; exact main native CI and live browser acceptance, no universal FPS claim. Historical architecture and verifier-generated candidate scope retained.

## Current verified receipt-readiness release · v114 (23 Dec 2026)

Receipt availability separates indexed versus hydrated evidence with localized explicit load/retry, stable exact source links, and no false absence; native 3-size/3-locale acceptance. Same 107 canonical/85 contextual,80 packs,12 canonical books,13,099 exact receipts,23,843 verified links,931 semantic claims and129 cross-text hubs. Immutable tree `a5169f71b4c3ffc36c7813c47ab2ee437694a1a4`, manifest `86c25fee643df7db8cf9783eef09ce2bbb028b2d08313500a0339e031415fc2e`; Web19,489, MCP12,359, Worker884,003 gzip. 292/292 live MCP,788 occurrences; all prior receipts and verified edges unchanged. No corpus queue change or universal FPS claim.

## Current verified Mahānipāta opening release · v115 (23 Dec 2026)

Temiya native Mūgapakkha story first leaf:122 exact pairs4320–4441,160 new edges including29 bilingual mentions and8 reviewed scoped claims,82 quarantine; all107 canonical targets. Now 24,003 verified links,939 semantic claims,13,221 receipts,81 physical packs,12 canonical books,107 canonical/85 contextual,129 cross-text hubs,16,961 quarantine. Prior corpus unchanged. Immutable tree `3e36f6de8f50f021af5576aa775da96b93f36ac5`, manifest `216ffdbd957880e4f334d1d6624a24f1680cd6f46bb42f9191c6300344bc6117`; Web19,648, MCP12,422, Worker885,520 gzip.295/295 local/live MCP/792 occurrences. Remaining stories pending; native CI and actual browser acceptance, no universal FPS claim.

## Current verified Mahājanaka release · v116 (23 Dec 2026)

Mahājanaka native story2:151 exact receipts/176 numbered Pāli stanzas,25 preserved 2:1 ranges,183 new edges incl22 bilingual mentions and9 reviewed scoped claims,116 quarantine. All107 targets. Now 24,186 verified links,948 semantic claims,13,372 receipts,82 physical packs,12 canonical books,107 canonical/85 contextual,132 cross-text hubs,17,077 quarantine. All prior corpus intact. Immutable tree `a1d86ca990744c02f24f9b683902ec0f69c5fc04`, manifest `fa3981898c3432e235fd3b443bd88b655f94fad25309ce1624c6be7d023a0a37`; Web19,729,MCP12,463,Worker887,394 gzip level9.298/298 local/live MCP/797 occurrences. Remaining stories pending; native CI and actual browser acceptance, no universal FPS claim.

## Current verified fifth ontology release · v117 (23 Dec 2026)

12 new canonical headwords, 69 paired lexical mentions, three scoped semantic claims, 61 quarantined; 24,258 verified links, 951 semantic claims, 13,372 exact receipts, 119 canonical and 85 contextual nodes, 142 cross-text hubs, 82 physical shards / 12 books. All prior verified edges and receipt anchors preserved. No new corpus leaf. Immutable tree 6c3c693c9bcc6065eb589712c6093c25713f908c, manifest 218d6716bde64d30e173d16f41c53cd9d1431c456df223d3257f322f601ab5ab; Web20,298, MCP13,078, Worker888,027 gzip. 301/301 local/live MCP/798 receipts and exact native CI. No corpus ingest; 82 collection manifests intact.

## Current verified accessibility release · v118 (23 Dec 2026)

Accessible SVG fallback now removes partially mounted 3D host DOM and AX leakage, preserves exact semantic edge identity, and allows Enter/Space keyboard selection with locale-pure graph labels and exact bilingual source receipts. All 24,258 verified edges, 951 semantics, 13,372 receipts, 17,138 quarantined candidates, 119 canonical headwords, 85 phrases, 142 hubs, 82 shards and 12 books unchanged. Immutable tree 6c3c693c9bcc6065eb589712c6093c25713f908c, manifest 218d6716bde64d30e173d16f41c53cd9d1431c456df223d3257f322f601ab5ab; Web20,298, MCP13,078, Worker888,237 gzip. 301/301 local/live MCP/798 receipts, six controlled no-WebGL locale/keyboard/AX checks and exact native main CI. No corpus ingest; 82 collection manifests intact.

## Current verified Sāma release · v119

125 exact bilingual receipts covering native numbered Pāli stanzas4618–4742 (one-to-one, no fabricated ranges), 45 strict lexical mentions and 11 scoped semantic claims across eight receipts, 182 new verified links overall and 110 quarantined candidates. Corpus now 24,440 verified links, 962 semantic claims, 119 canonical concepts, 13,497 receipts, 83 physical shards, 12 canonical books and 142 cross-text hubs. All prior 24,258 verified edges and 13,372 receipt metadata preserved. Only Sāma leaf completed; remaining stories pending. Immutable tree `f2149f33a1ac2e05fda48f059e8c2276d02c09e0`, manifest `b7475dfe9d445ad499783205226f3e8907d1ffe3f48dcfe69ff6cb619c4329cb`; Web20,378, MCP13,129, Worker889,985 gzip level9.304/304 local/live MCP/770 occurrences. Remaining stories pending; native CI and actual browser acceptance, no universal FPS claim.

- 2026-12-24T16:06:13.323519+00:00: Mahānipāta Nimī story4 Site v122 verified main/live, [PR30](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/30), exact code `23a3cd7a34db055279e178bab818033ce9417217`, main [CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51611312741). 165 exact bilingual receipts for 171 numbered stanzas 4743–4913, six unsplit 2:1 ranges, 118 lexical mentions +14 scoped semantic claims (11 supporting receipts) +166 structural =298 verified additions; 159 quarantine (157 bilingual misses, two sense exclusions), full119 canonical scan; all prior24,440 links and13,497 receipts unchanged. Totals24,738 verified links/976 semantic claims/13,662 receipts/142 hubs/84 packs/12 books/15,425 nodes. 575 unit checks; 307/307 exact local and HTTP MCP grounding with777 receipt occurrences;38/38 aliases and Dukkha 84 collections/573 edges/308 samples/61,201B. 282 live routes accounted (280 exact, 2 normalized host HTML); immutable277-file public and code archive equality, actual SI then PI range reading, SVG fallback, native exact main CI passed. Web20,457/MCP13,171/Worker904,623 gzip (+3,440 versus v121). Rotation1→2; next ontology-depth, next pending corpus Khaṇḍahāla. All six alignment ranges from the native BJT source preserved; no fabricated splits.

- 2026-12-24T17:43:50.659260+00:00: Site v123 sixth canonical ontology expansion, [PR31](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/31), exact code `2e97318afdc89eed68c0777f52a81b6a13d28a76`, [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51634915864). 12 promoted/new canonical concepts (9 distinct new IDs,3 stable promotions), 90 exact bilingual mentions and5 scoped semantic relations; 50 new quarantined candidates. All prior24,738 edges and13,662 receipts preserved. Totals24,833 verified/981 semantic/13,662 receipts/149 canonical-book bridges/131 canonical entities. 577 unit tests,310/310 local + HTTP grounding/778 exact receipt occurrences,60/60 ranked aliases,282 public routes (280 exact, 2 normalized host HTML). Worker 906,921 gzip (delta +2,298), Web20,873/MCP13,642. Actual bilingual reading and exact native CI verified; no corpus advancement. Rotation2→3; next UX depth, next corpus Khaṇḍahāla.

- 2026-12-24T19:11:10.965726+00:00: Site v124 [PR #32](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/32), exact code `7c021f367dc2925135042b394565e2f9e8afdf98`, [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51649103397). Sinhala Dhammapada editorial notes 9/81 → 81/81 (72 newly reviewed, 3 clarity amendments, zero material fidelity errors found; not human/scripture certification). Exact source/report/24,833 verified edges, 981 semantic claims, 13,662 receipts, 149 hubs and 17,457 quarantine unchanged. 579 checks (full CI Python; local 181 completed), 310/310 local and live MCP,778 receipt occurrences,60 aliases,282 public routes (280 exact,2 host HTML normalized). New six native Dhp69 bilingual/locale checks pass; existing complete native CI retained. Worker 910,653 gzip (+3,732); Web20,873 and MCP13,642 unchanged; immutable assets unchanged. Rotation3→0; next corpus Khaṇḍahāla. [Scope parity](DHAMMAPADA_EDITORIAL_PARITY.md).

- 2026-12-24T21:10:25.004614+00:00: Site v125 Khaṇḍahāla [PR #33](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/33), exact code `f32f004233578b28d909f175f66d841388a1d80d`, [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51662201709). 170 exact receipts +211 verified links (30 mentions,10 semantic,171 structural),102 held. 25,044 verified,991 semantic,13,832 receipts,149 hubs,85 packs/12 books. 587 checks; 313/313 local+live grounding, 763 receipt occurrences; 285 routes (283 exact,2 host HTML normalized),60 aliases, broad Dukkha 85 packs/577 edges/290 samples. Worker 912,333 gzip; Web20,949/MCP13,674; exact immutable 280 assets. Rotation0→1; next kn-ja-22-6. [Source audit](JATAKA_MAHA_KHANDAHALA_SOURCE.md).

- 2026-12-24T23:05:36.471873+00:00: Site v126 Bhūridatta [PR #34](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/34), exact code `9053868c3c9d8edf3987f98ea727f893945a52e6`, [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51679766280). 199 exact receipts +239 verified links (30 lexical,9 semantic,200 structural),210 candidates held; 25,283 verified/1,000 semantic/14,031 receipts/149 hubs/86 packs/12 books. 595 local checks; 316/316 local and live MCP with770 exact receipt occurrences, 60 aliases, broad Dukkha 86 packs/581 edges/294 samples (59,378B). 289 live routes (287 exact,2 strictly normalized host HTML), both immutable 285-file assets exact. Native SI/PI exact receipt and SVG fallback; actual hosted native WebGL CI. Worker 727,580 gzip (−184,753 vs v125; external locked Three.js vendor only, integrity and MIT notice pinned); Web 21,090/MCP 13,724 gzip. No weakened gate, no data truncation. Rotation1→2; next ontology/semantic depth; next corpus Mahānāradakassapa. [Source audit](JATAKA_MAHA_BHURIDATTA_SOURCE.md).

- 2026-12-25T01:06:18.425005+00:00: Site v127 Ontology depth ([PR #35](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/35), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51695576041)). 12 new canonical headwords, 98 exact paired mentions and eight scoped semantic claims; 39 quarantined. 143 canonical, 25,389 verified/1,008 semantic/14,031 unchanged receipts/158 hubs/86 packs/12 books, all prior 25,283 edges preserved. 600 local checks, 331/331 grounding (local and live), 108 ranked aliases, 289 verified routes; Worker 729,234 gzip bytes (delta +1,654), Web21,662/MCP14,331. No queue leaf changed; rotation2→3. [Ontology scope](ONTOLOGY_143_REVIEW.md).

- 2026-12-25T02:42:47.445536+00:00: Site v128 [PR #36](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/36), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51710223711). 55 additional exact-key Sinhala editorial explanations: Udāna35/35 and Itivuttaka38/38. 619/1008 scope notes localized across 86 packs; 389 remain. Source/report, 25,389 verified links, 1,008 semantic claims and 14,031 receipts unchanged. 602 unit checks, 331/331 local/live MCP, 108 aliases, 289 routes; Worker 732,606 gzip bytes (delta +3,372), Web21,662/MCP14,331 unchanged. Only vendor chunk/manifest replaced; 283 unchanged asset entries. No queue leaf changed; rotation3→0; next Mahānāradakassapa. [Scope parity](UDANA_ITIVUTTAKA_EDITORIAL_PARITY.md).

- 2026-12-25T04:07:15.498696+00:00: Site v129 [PR #37](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/37), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51718891410). Mahānāradakassapa: 191 exact receipts, 193 numbered Pāli stanzas, two shared Sinhala ranges; +297 verified (192 structural, 95 lexical, 10 semantic) and 190 quarantined; 25,686 links, 1,018 claims, 14,222 receipts, 159 cross-text hubs. 143 full canonical targets, all earlier records exact. 610 tests, 334/334 local/live MCP, 108 aliases, 292 routes; Worker 734,985 B gzip (delta +2,379), Web21,751/MCP14,351 B. Rotation0→1; Vidhura next. [Source scope](MAHANARADA_SOURCE_SCOPE.md).

- 2026-12-25T05:37:00.674839+00:00: Site v130 [PR #38](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/38), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51729729576). Vidhura: 321 exact receipts, 323 numbered Pāli stanzas, two shared Sinhala ranges; +429 verified (322 structural, 94 lexical, 13 semantic) and 343 quarantined; 26,115 links, 1,031 claims, 14,543 receipts, 159 cross-text hubs. 143 full canonical targets, all earlier records exact. 618 tests, 337/337 local/live MCP, 108 aliases, 295 routes; Worker 737,611 B gzip (delta +2,626), Web21,841/MCP14,373 B. Rotation1→2; ontology next. [Source scope](VIDHURA_SOURCE_SCOPE.md).

- 2026-12-25T08:12:31.184955+00:00: Site v131 Ontology depth ([PR #39](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/39), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51751767436)). 12 new canonical headwords, 99 exact paired mentions and six scoped semantic claims; 59 quarantined. 155 canonical, 26,220 verified/1,037 semantic/14,543 unchanged receipts/167 hubs/88 packs/12 books, all prior 26,115 edges preserved. 621 local checks, 349/349 grounding (local and live), 156 ranked aliases, 295 verified routes; Worker 738,660 gzip bytes (delta +1,049), Web22,379/MCP14,951. No queue leaf changed; rotation2→3. [Ontology scope](ONTOLOGY_155_REVIEW.md).

- 2026-12-25T09:47:29.427767+00:00: Site v132 Sinhala editorial parity ([PR #40](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/40), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51764204726)). 26 reviewed exact-key translations (Snp 67/67, Khp 11/11), all 674/1,037 scope-bearing edges, 363 await review. Stratified 40/40 exact receipts; 20/20 sampled verified mentions supported, 11 warranted holds, four ambiguous and five candidate false negatives for future review, zero promotions. No population estimate or human certification. 26,220 verified/1,037 semantic/14,543 receipts/167 hubs unchanged. 624 checks,349/349 local/live MCP,156 aliases,295 verified routes. Worker 740,721 gzip bytes (delta +2,061), Web22,379/MCP14,951 unchanged. Rotation3→0, no corpus leaf changed; next Ummagga. [Scope and sample review](SNP_KHP_EDITORIAL_AND_EVIDENCE_REVIEW.md).

- 2026-12-25T11:43:39.092451+00:00: Site v133 [PR #41](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/41), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51776154737). Ummagga: 310 exact receipts, 313 native numbered Pāli stanzas, three shared Sinhala ranges; +448 verified (311 structural, 127 lexical, 10 semantic), 324 quarantined. 26,668 links, 1,047 claims, 14,853 receipts, 167 cross-text hubs. 155 full canonical targets; prior records exact. 632 checks, 352/352 local/live MCP, 156 aliases, 298 routes; Worker 743,423 B gzip (delta +2,702), Web22,446/MCP15,009 B. Rotation0→1; next Mahānipāta Vessantara source alignment. [Source scope](UMMAGGA_SOURCE_SCOPE.md).

- 2026-12-25T13:44:58.580395+00:00: Site v134 [PR #42](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/42), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51792738051). Vessantara: 781 exact receipts, 793 native numbered Pāli stanzas (6792 absent), 12 shared Sinhala ranges; +930 verified (782 structural, 139 lexical, 9 semantic), 629 quarantined. 27,598 links, 1,056 claims, 15,634 receipts, 167 cross-text hubs. 155 full canonical targets; prior records exact. 640 checks, 355/355 local/live MCP, 156 aliases, 301 routes; Worker 746,425 B gzip (delta +3,002), Web22,588/MCP15,045 B. Rotation1→2; next ontology slot. [Source scope](VESSANTARA_SOURCE_SCOPE.md).

- 2026-12-25T15:38:39.987507+00:00: Site v135 [PR #43](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/43), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51804960123). Ninth ontology: +12 canonical headwords, +188 exact bilingual lexical links and +6 independently scoped semantic claims, 185 quarantined. 27,792 links, 1,062 claims, 15,634 unchanged exact receipts, 178 cross-text hubs, 167 canonical headwords. Prior graph evidence preserved. 644 local checks, 369/369 local/live MCP, 168 aliases, 301 routes; Worker 747,484 B gzip (delta +1,059), Web23,118/MCP15,585 B. Rotation2→3; no corpus leaf changed. [Review](ONTOLOGY_167_REVIEW.md).

- 2026-12-25T16:42:44.423347+00:00: Site v136 [PR #44](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/44), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51815157834). 30 independently AI-reviewed Sinhala scope notes; Theragāthā 54/148→84/148, all 699/1062→729/1062. Ten-item sense audit (5 verified supported, 2 possible false negatives, 3 warranted holds), no promotions. Source, report, 27,792 links, 1,062 semantic claims, 15,634 receipts and 178 hubs unchanged. 645 local checks, 369/369 local/live MCP, 168 aliases, 301 routes; Worker 750,962 B gzip (delta +3,478), Web23,118/MCP15,585 B. 295 unchanged assets; only manifest/vendor swap. Rotation3→0; no corpus leaf changed. [Review](THERAGATHA_EDITORIAL_PARITY.md).

- 2026-12-25T18:13:21.073946+00:00: Site v137 [PR #45](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/45), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51825843974). Kāmasuttaniddesa chapter 1: 69 receipts (including three genuine shared Sinhala ranges), full 167 targets, +201 links (114 mentions, 12 scoped semantic claims and 75 structural), 157 review holds; 27,993 verified links, 1,074 claims, 15,703 receipts, 178 hubs, 91 shards/13 books. 652 local checks, 372/372 local/live MCP, 168 aliases, 304 routes; Worker 753,521 B gzip (delta +2,559), Web23,286/MCP15,654 B. Rotation0→1; only kn-mn-1 done. [Scope](MAHANIDDESA_KAMA_SCOPE.md).

- 2026-12-25T20:03:29.962353+00:00: Site v138 [PR #46](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/46), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51837817430). Guhaṭṭhakasuttaniddesa chapter 2: 114 receipts (including one genuine shared Sinhala range), full 167 targets, +369 links (236 mentions, 11 scoped semantic claims and 122 structural), 274 review holds; 28,362 verified links, 1,085 claims, 15,817 receipts, 179 hubs, 92 shards/13 books. 656 local checks, 375/375 local/live MCP, 168 aliases, 307 routes; Worker 756,268 B gzip (delta +2,747), Web23,381/MCP15,691 B. Rotation1→2; only kn-mn-2 done. [Scope](MAHANIDDESA_GUHA_SCOPE.md).

- 2026-12-26T16:45:39.948740+00:00: Site v139 [PR #47](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/47), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51976495517). +12 canonical headwords, +32 exact bilingual mentions and +4 scoped claims, 4 held; 28,398 links, 1,089 claims, 15,817 unchanged receipts, 184 hubs. 660 local checks, 378/378 local/live MCP, 180 aliases, 307 routes; Worker 757,246 B gzip (delta +978), Web23,846/MCP16,289 B. Rotation2→3; no corpus leaf changed. [Review](ONTOLOGY_179_REVIEW.md).

- 2026-12-26T18:34:01.143804+00:00: Site v140 [PR #48](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/48), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51986972658). 20 new Sinhala Therīgāthā editorial scopes, 20 existing conditions retained; scope gap 95→75. Four held examples reviewed, none promoted. Bounded retry for 502/503/504 with exact same immutable source and hash, no bypass. Corpus unchanged 28,398 links/15,817 receipts, 179 canonical. 664 local checks, 378/378 MCP, 180 aliases, 307 routes; Worker 759,103 B gzip (+1,857), cores unchanged. Rotation 3→0. [Review](THERIGATHA_SINHALA_SCOPE_REVIEW.md).

- 2026-12-26T20:21:57.383738+00:00: Site v141 [PR #49](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/49), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52001880696). Mahāniddesa Duṭṭhaṭṭhakasuttaniddesa: 45 exact receipts, 173 links (107 lexical,13 semantic,53 structural), 172 held, all 179 targets. All 28,398 prior links/15,817 receipts preserved byte-exact; corpus 28,571 links,1,102 claims,15,862 receipts,184 hubs. 670 local checks,381/381 live MCP,180 aliases,310 live routes. Fixed exact identity-view deferred receipt test (3 pinned receipts, no eager load). Worker 760,799 B gzip (+1,696); rotation 0→1. [Review](MAHANIDDESA_DUTTHA_REVIEW.md).

- 2026-12-26T21:11:46.728606+00:00: Site v142 [PR #50](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/50), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52008165042). Heritage jewel Armillary, clean book list, one breadcrumb and all15 viewport × locale bounds passed native; 28,571 links,1,102 claims,15,862 receipts,179 canonical unchanged. 2,224 advisory quarantine hints only. 675 local tests,381/381 grounding,180 aliases,310 live routes. Worker 761,173 B gzip (+374), cores unchanged. Manual UX, rotation remains 1, queue leaves unchanged. [Audit](POST_GROWTH_HEALTH_AUDIT.md).

- 2026-12-26T23:03:19.585239+00:00: Site v143 [PR #51](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/51), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52019705840). Mahāniddesa Suddhaṭṭhakasuttaniddesa chapter 4: 59 exact receipts, 189 new verified links (108 lexical,14 semantic,67 structural),149 held, all 179 targets. Total 28,760 links,1,116 claims,15,921 receipts,184 hubs,94 physical packs/13 canonical books; all previous edges and receipt evidence preserved. 681 tests,384/384 live MCP,779 checked receipt occurrences,180 aliases,313 live routes. Worker 763,160 B gzip (+1,987), Web23,995/MCP16,393 B. All 15 native viewport/locale checks passed; actual managed SVG fallback displayed mnd4.5#s06 in SI/EN/PI, contact conditions feeling. Rotation1→2; next ontology depth, next pending corpus kn-mn-5. [Review](MAHANIDDESA_SUDDHA_REVIEW.md).

- 2026-12-27T01:04:28.728928+00:00: Site v144 [PR #52](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/52), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52032613003). 12 new canonical concepts (191 total), 60 exact mentions and 18 reviewed fingerprinted Mahāniddesa/Vessantara claims, 78 new verified links, 14 held. Total 28,838 links, 1,134 semantic claims, 15,921 unchanged receipts, 190 cross-text hubs,94 packs/13 books; no corpus change. 685 tests,398/398 live MCP,783 receipt occurrences,192 aliases,313 live routes; Worker764,926 B gzip (+1,766), Web24,378/MCP16,924 B. Native 15 locale/viewport and 90 fallback checks passed. Public managed browser (SVG fallback): EN, SI, PI verified for mnd3.7#s03, wisdom quells bodily misconduct, exact links kn-mn/53-0/pali and /sinh. English and Pāli show Pāli first; Sinhala shows Sinhala first. Rendered text fingerprint Pāli 1511 UTF-16 units / FNV-1a ce6df759, Sinhala 1405 / c7abe985; 1363/1363 viewport width. Public WebGL unavailable in this browser; exact main native CI covers the 15 locale/viewport combinations. Rotation2→3; next bilingual UX, then pending corpus kn-mn-5. [Review](ONTOLOGY_191_REVIEW.md).

- 2026-12-27T02:13:18.500593+00:00: Site v145 [PR #53](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/53), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52041934723). 30 additional Sinhala Therīgāthā explanations (26 receipt refs), 29 original conditions retained; remaining scope gap 75→45. Nine held candidates reviewed, none promoted. Corpus unchanged: 28,838 links,1,134 claims,15,921 receipts,191 canonical concepts,190 hubs,94 packs/13 books. 686 tests,398/398 live MCP,783 receipt occurrences,192 aliases,313 routes; Worker766,294 B gzip (+1,368), Web24,378/MCP16,924 B. Exact native viewport/locale and fallback CI passed. Public managed browser SVG fallback: SI/EN/PI thig103.7#s03 Path quells Lust (Sakulā); exact kn-thig/14-3/pali and /sinh links, correct first passage ordering SI versus EN/PI, rendered Pāli UTF-16 length78/FNVd546d371 and Sinhala104/cb62f7e9 matched pinned source; 1363/1363 width, Sinhala new scope and original qualifiers visible, EN original and PI explicitly labelled original editor note. Public native WebGL unavailable; native main CI passed. Rotation3→0; next kn-mn-5. [Review](THERIGATHA_SECOND_SINHALA_SCOPE_REVIEW.md).

- 2026-12-27T04:34:54.742458+00:00: Site v146 [PR #54](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/54), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52055077327). Mahāniddesa Paramaṭṭhakasuttaniddesa chapter 5: 40 exact receipts (8 root/32 exposition), 115 verified links (57 lexical,10 semantic,48 structural),114 held, all191 canonical targets. Totals 28,953 links,1,144 claims,15,961 receipts,190 hubs,95 shards/13 books. Prior 28,838 edges and15,921 receipts preserved. 691 tests,401/401 local/live MCP,791 receipt occurrences,192/192 ranked searches,316 live routes (314 exact +2 normalized host HTML), Worker768,592 B gzip (+2,298), Web24,427/MCP16,953 B. Public managed SVG fallback: SI/EN/PI mnd5.6#s03, exact kn-mn/75-1/pali and /sinh URLs, correct first passage ordering SI vs EN/PI; Pāli UTF-16 length273/FNVd71fab60 and Sinhala343/cb481820 matched pinned source. No horizontal overflow. Native exact main CI passed all 15 viewport/locale checks; no public native WebGL performance claim. Rotation0→1; next kn-mn-6. [Review](MAHANIDDESA_PARAMA_REVIEW.md).

- 2026-12-27T06:08:42.895812+00:00: Site v147 [PR #55](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/55), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52064325420). Mahāniddesa Jarāsuttaniddesa chapter 6: 80 exact receipts (10 root/21 quoted verses/3 attributed prose/46 exposition),201 verified links (98 lexical,13 semantic,90 structural),147 held, all191 canonical targets. Totals 29,154 links,1,157 claims,16,041 receipts,190 hubs,96 shards/13 books. Prior 28,953 edges and15,961 receipts preserved. 696 tests,404/404 local/live MCP,798 receipt occurrences,192/192 ranked searches,319 live routes (317 exact +2 normalized host HTML), Worker771,223 B gzip (+2,631),Web24,587/MCP16,973 B. Public managed SVG fallback: SI/EN/PI mnd6.10#s02, exact kn-mn-6/13-0/pali and /sinh URLs, first passage ordering SI vs EN/PI; Pāli UTF-16 length1400/FNV a762de7e and Sinhala1666/5792ec89 matched pinned source. No horizontal overflow at1363px. Native exact main CI passed 15 viewport/locale checks; no public native WebGL performance claim. Rotation1→2; next ontology/semantic depth, subsequent corpus kn-mn-7. [Review](MAHANIDDESA_JARA_REVIEW.md).

- 2026-12-27T08:37:59.465752+00:00: Site v148 [PR #56](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/56), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52079855531). Twelve new canonical headwords (203 total); 122 exact bilingual mentions and 10 fingerprinted semantic claims; 200 held. Total 29,286 links,1,167 claims,16,041 unchanged receipts,197 hubs,96 packs/13 books; every prior verified edge and receipt preserved. 700 local tests,407/407 live MCP,801 receipt occurrences,203/203 ranked live aliases,319 live routes (317 exact and 2 host-appended HTML normalized); native 15 viewport/locale and 126 fallback +6 deferred-receipt checks passed. Worker772,464 B gzip (+1,241), Web25,070/MCP17,496 B. Actual public EN/SI/PI mnd2.8#s06 exact kn-mn/40-0/pali and /sinh, Pāli330/FNV a15bfd8b, Sinhala438/943eec6e, 1363px no overflow. Public managed SVG fallback only; native exact CI passed. Rotation2→3; next bilingual UX, then kn-mn-7. [Review](ONTOLOGY_203_REVIEW.md).

- 2026-12-27T10:13:50.922758+00:00: Site v149 [PR #57](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/57), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52091808843). 30 additional Sinhala Therīgāthā scope explanations (29 exact receipt references); remaining gap45→15, 86/101 localized. All 914/1167 scope explanations localized; 10 held candidates reviewed with no promotion. Verified graph, receipt/index, report and quarantine byte-identical. 29,286 links,1,167 semantic claims,16,041 receipts,203 canonical concepts,197 hubs; 701 tests,407/407 live MCP,801 receipt occurrences,203/203 ranked aliases,319 live routes. Worker774,862 gzip B (+2,398), Web25,070/MCP17,496 B. Actual public receipt and hosted native checks recorded in queue. Rotation3→0; next kn-mn-7. [Review](THERIGATHA_BILINGUAL_QUALITY_3.md).

- 2026-12-27T13:40:49.224547+00:00: Site v150 [PR #58](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/58), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52113852161). Mahāniddesa Tissametteyyasuttaniddesa chapter 7: 58 exact receipts (10 root/48 exposition), 183 verified links (105 lexical,10 semantic,68 structural),135 held, all203 canonical targets. Totals29,469 links,1,177 claims,16,099 receipts,197 hubs,97 packs/13 books. Prior 29,286 edges and16,041 receipts unchanged. 706 tests,410/410 local/live MCP,812 receipt occurrences,203/203 ranked aliases,322 live routes (320 exact +2 normalized host HTML). Worker776,286 B gzip (+1,424), Web25,176/MCP17,594 B. Actual public SI/EN/PI mnd7.9#s01 source links kn-mn-6/27-5/pali and /sinh, paired Pāli82/FNVb7f8f32, Sinhala155/8984c5eb, no overflow1363px; native exact main CI passed. Rotation0→1, next kn-mn-8. [Review](MAHANIDDESA_TISSAMETTEYYA_REVIEW.md).

- 2026-12-27T15:40:52.159776+00:00: Site v151 [PR #59](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/59), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52128810683). Mahāniddesa Pasūrasuttaniddesa chapter 8: 60 exact receipts (11 root/49 exposition), 150 verified links (67 lexical,12 semantic,71 structural),88 held, all203 canonical targets. Totals29,619 links,1,189 claims,16,159 receipts,198 hubs,98 packs/13 books; prior29,469 edges and16,099 receipts unchanged. 711 tests,413/413 local/live MCP,818 receipt occurrences,203/203 ranked aliases,325 live routes (323 exact +2 recognized host HTML suffix). Worker778,051 B gzip (+1,765), Web25,259/MCP17,647 B. Public SI/EN/PI mnd8.11#s04 exact source links and paired Pāli733/FNV4b2cfe80, Sinhala890/FNVa7fc38c1, no overflow1363px; native hosted CI passed. Rotation1→2; next ontology/semantic-depth slot, then UX before kn-mn-9. [Review](MAHANIDDESA_PASURA_REVIEW.md).

- 2026-12-27T18:37:20.933245+00:00: Site v152 [PR #61](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/61), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52150559279). Eleven canonical path-factor/knowledge/liberation headwords (214 total), 25 exact bilingual mentions and 11 fingerprinted semantic claims. Total 29,655 verified links, 1,200 semantic claims, 16,159 unchanged source receipts, 199 hubs, 98 packs/13 books and 20,992 held unchanged. 714 local tests, 427/427 live MCP checks and 821 receipt occurrences, 214/214 Romanized aliases, 325 live routes (323 exact and two strictly normalized host HTML appendices), 642 immutable asset routes. Worker 778,904 B gzip (+853), Web 25,516/MCP 18,024 B. Actual public SI/EN/PI mnd8.11#s04 exact source links and receipt fingerprints; no horizontal overflow; SVG fallback only. Native feature/PR/main CI passed. Firebase exact main CI green, six sampled routes identical. Rotation 2→3; next bilingual UX, then pending kn-mn-9. [Review](ONTOLOGY_214_REVIEW.md).

- 2026-12-27T20:35:20.574170+00:00: Site v153 [PR #62](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/62), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52163669048). Thirty Sinhala editorial scopes: Therīgāthā 101/101 complete, Petavatthu 15/39, all books 977/1,200 (223 pending). Graph, report, 29,655 verified links, 1,200 semantic claims, 16,159 receipts, 214 canonical concepts, 199 hubs, 98 packs/13 books and 20,992 held unchanged. Read-only triage 2,261 hints, zero promotions; no measured precision/recall claim. 716 local tests, 427/427 live grounding checks and 821 receipts, 214/214 alias queries, 325 live routes (323 exact plus two strictly normalized host HTML appendices), 642 immutable asset routes. Worker 780,917 B gzip (+2,013), Web 25,516/MCP 18,024 B. Actual public SI/EN/PI thig106.13#s64 and pv1.1#s02 receipts and scope fingerprints exact; no horizontal overflow; SVG fallback only. Native feature/PR/main CI passed. Guarded Firebase same-SHA retry passed after upstream 503, seven sampled routes identical. Rotation 3→0; next kn-mn-9. [Review](THERIGATHA_FINAL_PETAVATTHU_FIRST_REVIEW.md).
