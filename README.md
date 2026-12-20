# Sinhala & Pāli Tipiṭaka Knowledge Graph

**Pilot only: Dhammapada.** This repository follows a receipt-first architecture: source ingestion → candidate extraction → deterministic verification → separate verified graph and review queue. The design is inspired by Viśvarūpa / KumoKG, not a reproduction of those systems.

## Reproduce the pilot

Python 3.10+; no external dependencies. From the repository root:

```sh
python scripts/ingest_bjt.py --fetch
python scripts/extract_graph.py
python scripts/verify_graph.py
python -m unittest discover -s tests -v
```

If preferred, copy the pinned source files into `data/raw/` as `kn-dhp.json` and `anchors.tsv` and omit `--fetch`. Both files are checked against the recorded SHA-256; verification independently rebuilds the normalized index from those same pinned bytes and compares the materialized index before accepting any receipts.

| Local path | Role |
|---|---|
| `data/raw/` | Pinned original JSON and anchor TSV |
| `data/processed/verses.json` | Canonical `dhp1` through `dhp423`, aligned Sinhala-script Pāli and Sinhala, BJT page/entry locator and optional upstream range |
| `graph/candidate_*.json` | All edge candidates initially marked `needs_review` |
| `graph/nodes.json`, `graph/edges.json` | Strict node objects and verified edges only |
| `graph/needs_review.json` | Quarantined edge candidates; never imported as verified edges |
| [`graph/verification_report.json`](graph/verification_report.json) | Source-free counts and verification outcomes |
| `web/`, `mcp/` | Placeholders only; no UI or server |

Outputs containing verbatim BJT text are intentionally generated locally and ignored by Git. Do not publish the bilingual artifacts without checking redistribution permission. Source: [Path Nirvana Foundation / Buddha Jayanthi Tripitaka](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486), pinned `public/static/text/kn-dhp.json` and `dev/cst-map/anchors.tsv`. The upstream [license notice](https://github.com/pathnirvana/tipitaka.lk/blob/0e53332d94648a5a9a57c2cf54fa3dfd22556486/LICENSE.md) explicitly covers the BJT Pāli text under CC BY-ND and does not grant a Sinhala translation license.

## What the gate means

The verifier checks that every approved receipt is the exact unmodified Pāli **and** Sinhala text of the same canonical verse, validates the edge endpoints and relation, and reruns the narrow lexical or curated phrase tests. No language model is involved. `mentions` means the dictionary matches both languages, not that a teaching has been inferred. `described_as` and `quells` use a few curated verse-specific conditions. Dhp 279’s wider “all dhammas → not-self” candidate is held for review because the Sinhala gloss specifies the five aggregates. Exact quotation checks are not proof that every translation is equivalent, that text classification is exhaustive, or that an interpretation is historically or doctrinally correct.

Each verse is a `Sutta`-type citation node for this pilot, not a claim that each verse is itself a standalone sutta. The model reserves Person, Place and Event for evidence-backed additions; this build does not invent them from commentarial stories. The 10 unnumbered summary rows are excluded; the upstream range crosswalk does not cover Dhp 320–333, but those verses retain their native BJT anchors. A native route is `https://tipitaka.lk/kn-dhp/<page>-<entry>/pali` or `/sinh`.

Review the report before adding other collections or building an explorer.

