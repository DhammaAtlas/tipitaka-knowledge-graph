# Tipiṭaka Cosmos: Sinhala & Pāli Knowledge Graph

A citation-first **Dhammapada, Udāna and Itivuttaka** explorer inspired by Viśvarūpa / KumoKG. Verses, suttas, chapters and canonical concept nodes form three text galaxies. A concept becomes a cross-text hub only when verified evidence connects it to more than one book; the viewer marks all-three hubs separately.

## Hosted explorer

[Open Tipiṭaka Cosmos on ChatGPT Sites](https://dhammapada-cosmos.laceypigeon64.chatgpt.site)

The hosted explorer is public; no sign-in is required. It opens in a Sinhala-first, full-bleed Canonical Constellation, with options to reveal contextual phrases or explore Full Cosmos. It also offers guided journeys, cross-text comparison tabs, Sinhala/Pāli/English search, and Sutta Path with exact bilingual receipts. On the hosted Site the browser reads the pinned Path Nirvana source directly when a receipt is opened, verifies its SHA-256 and verse locator, and displays the selected pair in memory. The entry screen downloads only the core graph. Full Cosmos loads the selected collections, and opening a receipt loads only its own collection metadata before verifying the bilingual text upstream. The public bundle contains no verbatim verse text. Each receipt retains both Tipitaka.lk source links.

## v1.0 scope: three collections

| Collection | Indexed texts | Exact bilingual receipts | Verified links | Semantic claim receipts |
|---|---|---:|---:|---:|
| Dhammapada | 423 numbered verses | 423 | 957 | 75 |
| Udāna | 80 suttas | 618 | 886 | 27 |
| Itivuttaka | 112 suttas | 815 | 1,402 | 31 |
| **Total** | | **1,856** | **3,245** | **133** |

Udāna and Itivuttaka receipts count aligned segments, not separately numbered canonical verses. Semantic links are a subset of verified links. The report also covers **44** multi-text hubs; **13** have verified connections in all three collections:

Appamāda (`appamada`), Citta (`citta`), Dukkha (`dukkha`), Jarā (`jara`), Kamma (`kamma`), Maraṇa (`marana`), Mettā (`metta`), Nibbāna (`nibbana`), Paññā (`panna`), Sati (`sati`), Sīla (`sila`), Sukha (`sukha`), Taṇhā (`tanha`).

These are shared indexed concepts, not claims that every occurrence has the same meaning. See the [verification report](graph/verification_report.json) for per-collection receipts and editorial scope.

Use ASCII entity IDs in links and MCP calls (for example, `jati` for jāti, birth). Sinhala-script Pāli display labels remain intact. Editorial labels name a graph concept; always open the cited passage for the actual wording.

## Book packs and ontology

Each manifest in [`packs/`](packs/) declares the collection's source pin and parser layout. The shared pipeline reconstructs receipt IDs and replays the bilingual verifier before exporting any edge. Layout adapters normalize the differences between numbered verses and prose segments; they do not define a weaker evidence gate for any book.

The verification report distinguishes **64 canonical concepts and figures** from **93 contextual phrase nodes**. The Canonical Graph starts with canonical hubs; enable contextual phrases to see narrower analytic nodes. Full Cosmos, search and cited paths retain contextual evidence. Editorial scope and conditions are metadata, not verbatim passage text or new evidence.

Candidate counts are reported by collection, with the number of receipt–entity pairs searched and the same bilingual, Pāli-only and Sinhala-only candidate classifications. Quarantine counts include uncertainty, not errors in the BJT. A fixed ten-target probe also runs the same normalized forms and rules across all three collections for comparison. Candidate yield is not recall or precision; measuring those would require a separately labelled reference set.

For the four-step contributor workflow, see [Adding a collection](docs/ADDING_A_COLLECTION.md).

## Generate the verified graph

Use Python 3.10+ (no third-party Python packages). Run from the repository root:

```sh
python scripts/ingest_bjt.py --fetch
python scripts/extract_graph.py
python scripts/verify_graph.py
python -m unittest discover -s tests -v
```

Alternatively, put the four pinned source files (`kn-dhp.json`, `kn-ud.json`, `kn-iti.json` and `anchors.tsv`) in `data/raw/` and omit `--fetch`. The verifier rebuilds the normalized index from the pinned, SHA-256-checked files before checking receipts.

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

[Read the current machine-readable verification report](https://raw.githubusercontent.com/chamarairesh1982/tipitaka-knowledge-grap/main/graph/verification_report.json). The `research_context` section records the source edition and pinned inputs, how to interpret each evidence class, a citation index of the verified semantic readings, and cross-text hubs with per-collection counts and example receipts. Use the receipt ID to open both primary-source links or call `get_verse_receipt` via MCP. Public MCP returns IDs and links; local MCP returns the bilingual text. The report does not substitute for reading a passage, and a graph path is not a doctrinal inference.

Regenerate and commit `graph/verification_report.json` with every change to sources, ingestion or graph rules. After regeneration, run `git diff --exit-code -- graph/verification_report.json` to check that the committed report is current. Builds stay pinned to reviewed source revisions rather than silently accepting upstream edits.

## Grounding checks

[The 25-case MCP suite](evals/) checks multilingual search, scope refusals, exact source receipts and directed paths through the official MCP client: `python scripts/run_evals.py` after installing MCP dependencies and generating the graph. CI regenerates the pinned report, tests the pipeline, runs the MCP and grounding checks, and builds the web app.

## Run the explorer locally

Use Node.js 24+ and npm. Generate the graph first, then from the repository root:

```sh
cd web
npm ci
npm run dev
```

Open http://127.0.0.1:5173 (or the port printed by Vite). To verify the viewer build, run `npm test` and `npm run build`, then `npm run preview` to serve it locally (default port 4173). The build generates a compact core and quote-free collection assets from the local graph into `web/public/data/`; production copies those generated assets into `web/dist/data/`. Local web receipts use the same checked upstream source as the public site. For an offline bilingual receipt, use the local MCP server or private shard export described in the [collection checklist](docs/ADDING_A_COLLECTION.md). Sinhala is the default for the interface, graph labels and reading order. English switches the interface and labels to English. Pāli changes the graph labels while keeping the modern controls in Sinhala. Search works in all three languages. Original BJT passages are not translated by the interface. Select any node or link for its original aligned verse receipt. Start with **Canonical Graph** for a readable semantic constellation and the 13 three-collection hubs. Choose **+ Contextual Phrases** to expand the semantic view or **Full Cosmos** to include chapters, verses, and segments. Use the collection filter to focus on one book or compare shared hubs across the three collections. The Sutta Path semantic-first option prefers routes with fewer non-semantic links, then fewer total hops. Each hop keeps both source links and reads the pinned bilingual text in the browser when requested. A path is for exploring related citations, not a logical proof or necessarily a chain of causes.

## Explore and share

- Select a node to focus the camera, label its visible one-hop neighbors and read the highlighted relation pills. The **Connected concepts** panel lists verified one-hop concept links by their recorded direction, with a selectable receipt for each. On a cross-text hub, compare the three collection tabs and follow the original BJT Pāli and Sinhala links. Conditions and reading notes are editorial metadata, not additional source text.
- In Canonical Graph, **Show all canonical labels** reveals all attested canonical entities in the active collection and requests their labels. In Full Cosmos, zoom or select a node to reveal local labels; the layout finds alternate positions before leaving a crowded label out. All the verified concept connections remain available in the inspector. Node and relation labels switch between Sinhala, Pāli and English; the Pāli relation pills are short interface glosses, not source quotations.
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

Run only the command for your client. The server reads the local verified graph over stdio; it does not expose a network service or use the public Site as a source. The four tools search concepts, return verse or segment receipts, find a shortest verified path, and compare a concept across the three texts. For Windows paths, examples and how to run a real-graph protocol test, see [MCP setup](mcp/README.md).

## Connect to the public read-only MCP endpoint

Choose **Connect Your AI (MCP)** in the live explorer, or run the one-line command for your client below. Use the remote server if you want verified graph results without cloning the repo. It returns citation IDs and Tipitaka.lk links, not copied bilingual text. For exact verbatim receipts in the MCP tool output, use the local stdio server above.

```sh
codex mcp add tipitaka-public --url https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp
claude mcp add --transport http --scope user tipitaka-public https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp
```

Use Streamable HTTP, not the legacy SSE transport. The endpoint is public and stateless with no account required. All four tools accept a collection and a limit (10 by default, at most 50). Directed paths follow asserted semantic predicates only; a browsing path may travel backwards without reversing the predicate. An empty result identifies the indexed collections and does not establish that a text or concept is absent from the Tipiṭaka. The Site viewer reads the original source directly for inline quotations. See [MCP setup and deployment](mcp/README.md) or the client docs for [Codex](https://developers.openai.com/learn/docs-mcp) and [Claude Code](https://code.claude.com/docs/en/mcp).

## What “verified” means

Every accepted connection cites an exact Dhammapada verse or an explicitly indexed Udāna or Itivuttaka sutta segment and verbatim Pāli and Sinhala from the same pinned source row. Bilingual lexicon rules accommodate curated stems, inflections and equivalents without rewriting the receipt. A mention attests a term, not a doctrinal relationship. Only reviewed compound forms and context-checked Classical Sinhala equivalents can extend the matcher. Semantic relations are narrower and require verse-specific rules for the relationship itself. Ambiguity stays in the review file.

The 26 Dhammapada chapters use BJT structure for membership. Dhp 320–333 are absent from the upstream crosswalk, so their chapter range uses a labelled local fallback based on the numbered BJT source rows; native BJT citation locations remain authentic. No upstream CST coordinate is invented. The report counts fallback use separately. Udāna 6.5 and 6.6 likewise use marked native BJT heading fallbacks. The Udāna receipt ID suffix (such as `ud1.1#s02`) identifies an aligned source segment, not a newly asserted canonical verse number. The same distinction applies to Itivuttaka segment IDs such as `iti1#s01`. See the [three-text audit](docs/pipeline-v6.md).

## Data attribution and redistribution

The web app self-hosts Noto Sans Sinhala and Cormorant Garamond under the included [font licences](web/public/licenses/).

Source: [Tipitaka.lk / Path Nirvana Foundation, Buddha Jayanthi Tripitaka](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486), pinned `public/static/text/kn-dhp.json`, `public/static/text/kn-ud.json`, `public/static/text/kn-iti.json` and `dev/cst-map/anchors.tsv`. The upstream [licence notice](https://github.com/pathnirvana/tipitaka.lk/blob/0e53332d94648a5a9a57c2cf54fa3dfd22556486/LICENSE.md) applies CC BY-ND to the BJT Pāli text, not the Sinhala translation. Raw files and generated quote-bearing files stay local, excluded from Git. Do not deploy or redistribute them without checking permission.

## Publishing the split graph

The viewer reads its versioned collection and journey configuration from the core manifest, not React constants. A matching `build_id` and `schema_version` are required before a shard can merge; a version mismatch offers a reload. Exact upstream BJT source bytes are stored in browser IndexedDB, with per-source byte limits and cache keys based on SHA-256 and rechecked before use. If storage is unavailable, the reader still loads the source normally. Romanized Pāli labels are a search aid, never expanded verification rules. Dependent Origination is discoverable as a guided topic rather than a fabricated entity.

The public Worker handles the UI and request routing, and pins the exact bytes of its graph files by digest. The viewer topology and MCP indexes are uploaded as **quote-free** external assets. The public MCP serves search, comparison and directed paths from `mcp_core_index.json`; receipt lookup and browsing load collection shards on demand. The optional collection scope keeps a browsing query inside that collection. Unscoped browsing can cross books where the graph actually connects them. The old `/graph/verified_graph.json` HTTP route is retired; local stdio still reads its private verified graph.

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

CI enforces both raw and compressed Worker budgets. Asset bodies do not count toward those bundle budgets. A larger corpus still needs cold-fetch, memory, latency and availability measurements; per-book files can be split further if those measurements require it. Optional receipt-range fields and the 1:N alignment rules are in [the pack guide](packs/README.md). The verification report includes a non-blocking canonical/contextual balance warning.
