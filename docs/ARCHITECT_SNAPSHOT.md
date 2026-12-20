# Tipiṭaka Cosmos: architecture snapshot

**Baseline:** [`84b94c1`](https://github.com/chamarairesh1982/tipitaka-knowledge-grap/commit/84b94c1bd5bf7dec2888150554ae6fd6c1a838ef), public Site v13, 20 Dec 2026. **Scope:** Dhammapada (Dhp), Udāna (Ud), Itivuttaka (Iti) in the Buddha Jayanthi Tipiṭaka (BJT). “Verified” means a deterministic receipt and rule check, not a claim that every editorial reading is uniquely correct.

## 1. Repo Map & Tech Stack

```text
packs/                      # source pin, book manifests, ontology tiers, editorial conditions
scripts/
  ingest_bjt.py             # fetch/hash, normalize three layouts into one corpus
  extract_graph.py          # structural, lexical and reviewed semantic candidates
  verify_graph.py           # pass/quarantine; report_context.py + integrity_audit.py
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
evals/golden_queries.json  # protocol-level grounding contract (25 cases)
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

**Semantic edge** (public core; editorial conditions are a scoped interpretation, not source words):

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

**Bilingual receipt** (one exact normalized BJT segment, `data/processed/verses.json` → `itivuttaka.segments`):

```json
{
  "id": "iti44#s03",
  "pali": "2. කතමා ච භික්ඛවෙ සඋපාදිසෙසා නිබ්බානධාතු?",
  "sinhala": "2. මහණෙනි, සෝපාදිශේෂ නිර්‍වාණධාතු කවරේ ද?",
  "sutta_id": "iti44",
  "chapter_id": "iti-vagga-2-2",
  "type": "paragraph",
  "source_page": 25,
  "source_entry": 4,
  "printed_page": 368,
  "bjt_anchor": "kn-iti/25-4",
  "anchor_origin": "bjt_paired_row"
}
```

The private edge format also has both exact quote strings, and reviewed semantic edges carry their `evidence_gate`. Public edges exclude verbatim text. `edge_index` identifies export order, not a durable database key; use `(ref, source, predicate, target)` for edge identity.

## 3. Verification & Provenance Pipeline

**Inputs → candidates → verifier → graph/quarantine/report → public web/MCP.** [BJT source](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486) is commit-pinned. `packs/source.json` pins the CST crosswalk; each book manifest pins its source file and expected adapter. SHA-256 authenticates exact input bytes against the repository's pins, not historical authenticity.

Deterministic gates:

1. Validate book manifests, the allowed adapters and unique reference namespace. Hash inputs before parsing; rebuild the source index and require exact equality with the saved processed index. Layout-specific gates check filenames, bilingual page/row pairing, headings and numbering, valid native positions, crosswalk ranges/coverage and expected counts. Declared gaps/excluded summaries and one-sided rows are recorded; fallback BJT anchors are not invented CST offsets.
2. Recompute the entire expected node inventory: exact keys, known types, non-empty strings, ASCII unique IDs, no placeholder Pāli names, expected content/tier, no missing nodes. Candidate edges require an exact core schema, string fields and valid status enum. Ignore caller-supplied verdict/editorial fields when earning verification.
3. Quarantine repeat edge identities, unknown endpoints/refs and any receipt whose **full** Pāli/Sinhala strings differ from its indexed source row. `part_of` must match the exact verse→vagga, segment→sutta or first-segment-backed sutta→vagga rule.
4. `mentions` must start at the receipt ID, target a concept enabled in that book and pass **both** language checks. Semantic edges require an allowlisted, directed, receipt-specific rule: a reviewed bilingual fingerprint or an explicit Dhp rule with all required Pāli and Sinhala fragments. Reject unsupported predicates/endpoints and stale fingerprints. Rebuild editorial scope/conditions from reviewed rules; every condition must attach to a verified claim.
5. Require a non-empty verified graph; export only endpoints of approved edges and their exact anchors. The audit rejects isolated nodes, duplicate node/edge IDs (or implicit identities), missing endpoints, non-verified export edges, reversed asymmetric triples and same-receipt reversed duplicates for symmetric contrast. Verify both tiers and all three labels (export and catalog), matching pack/anchor/ref metadata, exact HTTPS Tipitaka.lk language URLs, and no missing/extra/repeated public semantic claim entries. Log weak components separately. CLI invalidates old export/report outputs before rechecking.
6. **CI** on push, pull request or manual run: rebuild from the pin, require zero tracked report diff, run Python verifier/schema tests, MCP protocol tests against the real generated graph, 25 golden evals, Vite build and frontend tests, sharding tests and Worker packaging. Packaging compares public shard bytes with a fresh projection and rejects non-verified or quote-bearing public input. CI uploads a quote-free eval summary.

**Lexical verification is not fuzzy search.** Normalize each language to NFC, remove joiners for comparison, split Sinhala-script tokens while retaining combining marks, match approved surface forms/stems and multi-token phrases, and use explicitly reviewed whole-token Pāli compounds or receipt-specific epithets. Each adapter has a vetted term inventory; loose legacy Dhp cues can nominate but cannot verify. MCP fuzzy lookup only finds entity labels; it cannot approve graph edges.

**Quarantine:** 2,238 candidates (Dhp 1,050, Ud 234, Iti 954): 2,237 missing a verified match in at least one language, one explicit bilingual semantic rule mismatch. This includes one-sided/ambiguous language matches and legacy hints, not necessarily errors in the source. Exact source text alone does not establish a mention or support a reading. The common matched-target probe is diagnostic; it is not a precision/recall benchmark.

## 4. Web UI & Scaling Architecture

| Public JSON asset | Raw bytes | gzip bytes |
|---|---:|---:|
| Initial `data/core_graph.json` | 138,523 | 19,378 |
| `data/collections/dhp.json` | 243,804 | 20,543 |
| `data/collections/ud.json` | 337,255 | 19,660 |
| `data/collections/iti.json` | 507,021 | 29,269 |

Core gzip size verified on the live Site; shard figures are generated level-9 gzip sizes. The old live monolith was 1,153,426 raw / 75,749 compressed bytes. These are graph-only sizes, not total page weight.

- **Data flow:** Core contains entities, sutta/chapter headers, semantic edges, a shard manifest, scope counts and compact attestation summaries. Shards hold verse/segment nodes, structural/mention edges and native receipt locators. Default Canonical mode and collection-filter changes there do not fetch shards. Full Cosmos, explicit receipt/collection evidence requests, or a structural route request load scoped shards on demand. Loader deduplicates in-flight requests, caches successful shards in page memory, preserves exact edge identity and validates references/endpoints. A compatible monolith still exists but is not fetched by the viewer.
- **Receipt access:** The public shards contain no bilingual passages. The browser fetches the pinned original BJT book when first needed, checks hash, shape and native row alignment, and displays only the selected pair in memory. Both source links remain available. The optional local-only shard export can contain the exact pairs. Upstream reuse terms describe Pāli; they do not grant redistribution of Sinhala.
- **Scene:** Lazily load Three.js/force graph; Canonical, + Contextual Phrases and Full Cosmos views; gold shared hubs, focus halos, dimmed unrelated nodes, active links and directional/scope-aware receipt inspection. Camera fit/zoom/flight and reduced-motion support. Graph mixes semantic, lexical and structural links; a browsing path is not transitive entailment.
- **Labels and mobile:** Project world positions to screen. Rank focus/path/neighbor labels and gold edge midpoint badges ahead of bridge/default labels; use zoom level, measured text, stable alternative positions and collision/obstacle checks; hide labels that cannot fit. Responsive CSS grid, mobile inspector sheet, safe-area scroll padding, touch zoom and persistent reading size; WebGL failure falls back to search, receipts and paths. On large Full views, target render budget is 3,500 nodes/7,000 edges while retaining active selection/path data. This bounds rendering, not parsing, searching or download size.
- **Languages:** `si` default (Sinhala chrome and translation-first receipt), `pi` (Pāli graph labels in Sinhala script; Sinhala chrome), `en` (English chrome/labels). Scripture quotations are not translated by the UI. URL state preserves language, view, collection, selected node/path or guided journey.

## 5. MCP Server & Grounding Evals

Public endpoint: [`/api/mcp`](https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp) on the Site. Stateless Streamable HTTP with JSON POST responses; no GET/SSE stream, no secret, no writes, default-deny browser Origin, single JSON-RPC messages, 16 KiB input and 64 KiB tool-result JSON limit. Local stdio exposes the same tools, but may return the exact protected bilingual text. Remote returns traceable links, not quotes.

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

Golden suite: **5 compare, 4 search, 5 empty/scope, 5 path, 5 receipt, 1 segment-list**. Checks shared/one-book concepts, cross-script aliases and typos, unsupported books and wrong scopes, no reversed assertions in directed mode, browsing direction, hop truncation, native fallback anchors, exact bilingual local text vs. no public quotes, and exact receipt refs plus both source URLs (63 receipt occurrences). Latest: 25/25 locally and over live HTTP. No exhaustive alias ambiguity, multi-edition/parallel-text mapping, split/merged translation alignment, or large-graph concurrency/latency evals.

## 6. Current Metrics & Known Limitations

- **Corpus:** 423 Dhp verses, 618 Ud segments (80 suttas), 815 Iti segments (112 suttas); 1,856 exact receipts. These are paired records, not equivalent verse counts across books.
- **Graph:** 2,250 extracted nodes, **2,245 exported**, zero orphans; 16 weak components (largest 2,210). 157 curated entities: 64 canonical, 93 contextual; 152 appear in the export. 13 three-collection hubs. **3,245 verified edges**: 2,048 structural, 1,064 mentions, 133 semantic (130 distinct directed triples, 96 supporting refs); 10 semantic edges include editorial conditions. 2,238 candidates quarantined.
- **Release evidence:** 1 core + 3 collection shards. [CI run](https://github.com/chamarairesh1982/tipitaka-knowledge-grap/actions/runs/50611939957): 98 tests (37 Python, 8 MCP, 49 web, 4 sharding), separate from 25 golden evals. [Full integrity report](../graph/verification_report.json).

**Before 50,000+ real nodes:**

1. **Alignment first.** Book manifests do not make layouts interchangeable. Add Sutta Nipāta tests for Sinhala translations spanning multiple Pāli verses, prose and sparse crosswalks; preserve range receipts rather than inventing one-to-one translations. Dīgha, Majjhima and Saṃyutta need layout and reference coverage fixtures. Generalize frontend scopes, source locator/hash checks and journeys currently keyed to the existing collections. See the [four-step checklist](ADDING_A_COLLECTION.md).
2. **Measure and bound the expensive paths.** The 50,003-node synthetic fixture checks that structural volume stays out of the initial core; it is not a production benchmark. Large shards still download/parse as whole books; loaded graphs and search/scoping run in browser memory. Test slower mobile devices, memory and selection/zoom responsiveness. Add subdivision by chapter/sutta, incremental indexing and off-main-thread or server-side work if budgets fail. 3D rendering caps alone do not solve network or parse cost.
3. **Separate static serving from MCP indexes if needed.** The Worker currently embeds compressed static assets plus a monolithic quote-free graph; the MCP index is built lazily per isolate. Profile cold starts, memory and response latency under concurrency; move large assets out of the Worker and use compact scoped indexes as corpus size grows. Add release/version compatibility checks for core and shards; retain pinned provenance and direct links.
4. **Measure grounding quality separately from deterministic validity.** Review false-positive stems, one-sided variants and sense-specific epithets with bilingual gold sets per book. Expand negative, morphology, alignment and edition-change cases. Keep editorial inference separate from primary text; do not connect genuine weak components just to improve a graph metric.
