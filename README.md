# Tipiṭaka Cosmos: Sinhala & Pāli Knowledge Graph

A citation-first explorer of **Dhammapada, Udāna, Itivuttaka, Sutta Nipāta, Khuddakapāṭha, Theragāthā, Therīgāthā, complete Vimānavatthu, complete Petavatthu, Buddhavaṃsa, the numbered conduct narratives of Cariyāpiṭaka, and Jātaka Ekakanipāta and Dukanipāta (357 native BJT stanzas only)**. A cross-text hub links an entity to more than one canonical text through verified evidence. See the [Jātaka source audit](docs/JATAKA_EKAKANIPATA_SOURCE.md) and the [ordered corpus queue](docs/INGESTION_QUEUE.json) for remaining units.

## Hosted explorer

[Open Tipiṭaka Cosmos on ChatGPT Sites](https://dhammapada-cosmos.laceypigeon64.chatgpt.site)

The hosted explorer defaults to Sinhala on a first visit (saved and explicit English/Pāli choices are honored) and **Galaxy Cosmos**: canonical book clusters with shared, gold concept hubs in the centre. **Concept Web** isolates doctrinal links; **Full Verses** loads the selected book or chapter on demand. Filter by topic or canonical book and its nested chapters, or search in English, Sinhala, Sinhala-script Pāli and Romanized Pāli. Attestation filaments summarize verified references; they are not additional semantic claims. On browsers without WebGL, the 2D constellation keeps the same book structure and inspection controls. Exact BJT passages are read from the pinned Path Nirvana source and verified in the browser; the public graph files never republish the verse text. Each receipt keeps both Tipitaka.lk source links.

## Verified release files

[`release-assets/`](release-assets/) mirrors the latest verified public graph and MCP indexes on `main`. This snapshot contains generated assets only, not raw BJT files or verbatim Sinhala receipts. The live site uses an immutable, quote-free commit in [DhammaAtlas/tipitaka-release-assets](https://github.com/DhammaAtlas/tipitaka-release-assets), while the code repository retains the identical `cosmos-release-assets` tree for reproducibility and rollback. Follow the [ingestion queue](docs/INGESTION_QUEUE.json) and [deployment migration record](docs/DEPLOYMENT_MIGRATION.md) for the exact deployed asset and code identities.

All indexed physical shards scan the same **64 canonical targets**; Itivuttaka retains two extra legacy targets. The preceding Galaxy backfill added **1,829 verified mentions** and **94 receipt-verified semantic links** across Sutta Nipāta, Khuddakapāṭha, and Theragāthā. Editorial conditions delimit the claims; parallel passages may support the same relation and do not count as different doctrines. Uncertain or one-sided lexical matches remain unpublished. See the [verification report](graph/verification_report.json) for counts and audit details.

## Historical six-book checkpoint (earlier Theragāthā scope)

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

The verification report distinguishes **64 canonical concepts and figures** from **93 contextual phrase nodes**. The Canonical Graph starts with canonical hubs; enable contextual phrases to see narrower analytic nodes. Search and cited paths retain contextual evidence behind explicit interaction. Editorial scope and conditions are metadata, not verbatim passage text or new evidence.

Candidate counts are reported by collection, with the number of receipt–entity pairs searched and the same bilingual, Pāli-only and Sinhala-only candidate classifications. Quarantine counts include uncertainty, not errors in the BJT. The report records the common-matcher target list and per-collection probe counts for comparison. Candidate yield is not recall or precision; measuring those would require a separately labelled reference set.

For the four-step contributor workflow, see [Adding a collection](docs/ADDING_A_COLLECTION.md).

## Generate the verified graph

Use Python 3.10+ (no third-party Python packages). Run from the repository root:

```sh
python scripts/ingest_bjt.py --fetch
python scripts/extract_graph.py
python scripts/verify_graph.py
python -m unittest discover -s tests -v
```

Alternatively, put the seven pinned source files (`kn-dhp.json`, `kn-ud.json`, `kn-iti.json`, `kn-snp.json`, `kn-snp-2.json`, `kn-snp-3.json` and `anchors.tsv`) in `data/raw/` and omit `--fetch`. The verifier rebuilds the normalized index from the pinned, SHA-256-checked files before checking receipts.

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

Regenerate and commit `graph/verification_report.json` with every change to sources, ingestion or graph rules. After regeneration, run `git diff --exit-code -- graph/verification_report.json` to check that the committed report is current. Builds stay pinned to reviewed source revisions rather than silently accepting upstream edits.

## Grounding checks

[The 84-case MCP suite](evals/) checks multilingual search, scope refusals, exact source receipts and directed paths through the official MCP client: `python scripts/run_evals.py` after installing MCP dependencies and generating the graph. CI regenerates the pinned report, tests the pipeline, runs the MCP and grounding checks, and builds the web app.

## Run the explorer locally

Use Node.js 24+ and npm. Generate the graph first, then from the repository root:

```sh
cd web
npm ci
npm run dev
```

Open http://127.0.0.1:5173 (or the port printed by Vite). To verify the viewer build, run `npm test` and `npm run build`, then `npm run preview` to serve it locally (default port 4173). The build generates a compact core and quote-free collection assets from the local graph into `web/public/data/`; production copies those generated assets into `web/dist/data/`. Local web receipts use the same checked upstream source as the public site. For an offline bilingual receipt, use the local MCP server or private shard export described in the [collection checklist](docs/ADDING_A_COLLECTION.md). Sinhala is the first-visit default, or use `?lang=en`, `?lang=si` or `?lang=pi` to override a saved explicit preference. Sinhala displays the translation first; English and Pāli show the Pāli source first. Pāli uses Sinhala-script labels and compact reader controls. Search is available from the centered command field, `/` or `⌘K` (Ctrl+K on Windows/Linux). Results are grouped into concepts, suttas, passages and guided readings. Select a concept or citation to open the drawer; page through verified passages without adding verse nodes to the scene. The optional 3D passage lens is limited to one focus and one collection. The Sutta Path semantic-first option prefers routes with fewer non-semantic links, then fewer total hops. Each hop keeps both source links and reads the pinned bilingual text in the browser when requested. A path is for exploring related citations, not a logical proof or necessarily a chain of causes.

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

The 26 Dhammapada chapters use BJT structure for membership. Dhp 320–333 are absent from the upstream crosswalk, so their chapter range uses a labelled local fallback based on the numbered BJT source rows; native BJT citation locations remain authentic. No upstream CST coordinate is invented. The report counts fallback use separately. Udāna 6.5 and 6.6 likewise use marked native BJT heading fallbacks. The Udāna receipt ID suffix (such as `ud1.1#s02`) identifies an aligned source segment, not a newly asserted canonical verse number. The same distinction applies to Itivuttaka segment IDs such as `iti1#s01` and Uragavagga IDs such as `snp1.8#s08` (printed BJT verse 150, not verse 8). Uragavagga receipts use the native bilingual headings and exact row anchors; four CST links that land in the preceding sutta are logged and not used to infer boundaries. Sn 2 likewise uses its native heading sequence, rejects four mismatched CST rows and declares an explicit reference prefix for its physical shard. Sn 3 uses its own native bilingual anchors and rejects three CST rows pointing outside their named suttas; the BJT Nālaka receipt `snp3.11#s05` is printed verse 686. See the [three-text audit](docs/pipeline-v6.md).

## Data attribution and redistribution

The web app self-hosts Noto Sans Sinhala and Cormorant Garamond under the included [font licences](web/public/licenses/).

Source: [Tipitaka.lk / Path Nirvana Foundation, Buddha Jayanthi Tripitaka](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486), pinned `public/static/text/kn-dhp.json`, `public/static/text/kn-ud.json`, `public/static/text/kn-iti.json`, `public/static/text/kn-snp.json`, `public/static/text/kn-snp-2.json`, `public/static/text/kn-snp-3.json` and `dev/cst-map/anchors.tsv`. The upstream [licence notice](https://github.com/pathnirvana/tipitaka.lk/blob/0e53332d94648a5a9a57c2cf54fa3dfd22556486/LICENSE.md) applies CC BY-ND to the BJT Pāli text, not the Sinhala translation. Raw files and generated quote-bearing files stay local, excluded from Git. Do not deploy or redistribute them without checking permission.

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

CI enforces raw and compressed budgets for both core indexes and the Worker. Asset bodies do not count toward those bundle budgets. A larger corpus still needs cold-fetch, memory, latency and availability measurements; per-book files can be split further if those measurements require it. Optional receipt-range fields and the 1:N alignment rules are in [the pack guide](packs/README.md). The verification report includes a non-blocking canonical/contextual balance warning.
