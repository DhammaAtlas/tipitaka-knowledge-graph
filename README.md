# Tipiṭaka Cosmos: Sinhala & Pāli Knowledge Graph

A citation-first Dhammapada explorer inspired by Viśvarūpa / KumoKG. The graph connects verses, their chapters, and a curated set of concepts, figures and similes. This pilot covers **only the Dhammapada**.

## Hosted explorer

[Open Dhammapada Cosmos on ChatGPT Sites](https://dhammapada-cosmos.laceypigeon64.chatgpt.site)

The hosted explorer is public; no sign-in is required. It includes Concept Graph and Full Cosmos views, Sinhala/Pāli/English search, and Sutta Path with exact bilingual receipts. On the hosted Site the browser reads the pinned Path Nirvana source directly when a receipt is opened, verifies its SHA-256 and verse locator, and displays the selected pair in memory. The public bundle contains no verbatim verse text. Each receipt retains both Tipitaka.lk source links.

## Generate the verified graph

Use Python 3.10+ (no third-party Python packages). Run from the repository root:

```sh
python scripts/ingest_bjt.py --fetch
python scripts/extract_graph.py
python scripts/verify_graph.py
python -m unittest discover -s tests -v
```

Alternatively, put the two pinned source files (`kn-dhp.json` and `anchors.tsv`) in `data/raw/` and omit `--fetch`. The verifier rebuilds the normalized index from the pinned, SHA-256-checked files before checking receipts.

| Path | Purpose |
|---|---|
| `data/raw/` | Local pinned BJT source and upstream anchors |
| `data/processed/verses.json` | Canonical verse IDs and aligned original text |
| `graph/verified_graph.json` | Only verified edges, connected nodes and the data required for receipts |
| `graph/needs_review.json` | Quarantine; not loaded by the viewer |
| [`graph/verification_report.json`](graph/verification_report.json) | Tracked counts and provenance, with no verbatim verse text |
| `web/` | Local Vite / React / 3d-force-graph explorer |
| `mcp/` | Placeholder for future read-only access |

## Run the explorer locally

Use Node.js 24+ and npm. Generate the graph first, then from the repository root:

```sh
cd web
npm ci
npm run dev
```

Open http://127.0.0.1:5173 (or the port printed by Vite). To verify the viewer build, run `npm test` and `npm run build`, then `npm run preview` to serve it locally (default port 4173). In both modes the graph is read from the local checkout, not bundled into `web/dist/`. Search in Sinhala, Pāli or English regardless of the current label language. Select any node or link for its original aligned verse receipt. Use **Concept Graph** for a semantic overview or **Full Cosmos** to include chapters and verses. The Sutta Path semantic-first option prefers routes with fewer non-semantic links, then fewer total hops. Each local hop shows its verse and verbatim bilingual evidence; the hosted Site reads and verifies the pinned upstream text in the browser and keeps links to Tipitaka.lk. A path is for exploring related citations, not a logical proof or necessarily a chain of causes.

## What “verified” means

Every accepted connection cites an exact canonical verse and verbatim Pāli and Sinhala text from the same pinned source row. Bilingual lexicon rules accommodate curated stems, inflections and equivalents without rewriting the receipt. A mention attests a term, not a doctrinal relationship. Only reviewed compound forms and context-checked Classical Sinhala equivalents can extend the matcher. Semantic relations are narrower and require verse-specific rules for the relationship itself. Ambiguity stays in the review file.

The 26 Dhammapada chapters use BJT structure for membership. Dhp 320–333 are absent from the upstream crosswalk, so their chapter range uses a labelled local fallback based on the numbered BJT source rows; native BJT citation locations remain authentic. No upstream CST coordinate is invented. The report counts fallback use separately.

## Data attribution and redistribution

Source: [Tipitaka.lk / Path Nirvana Foundation, Buddha Jayanthi Tripitaka](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486), pinned `public/static/text/kn-dhp.json` and `dev/cst-map/anchors.tsv`. The upstream [licence notice](https://github.com/pathnirvana/tipitaka.lk/blob/0e53332d94648a5a9a57c2cf54fa3dfd22556486/LICENSE.md) applies CC BY-ND to the BJT Pāli text, not the Sinhala translation. Raw files and generated quote-bearing files stay local, excluded from Git. Do not deploy or redistribute them without checking permission.
