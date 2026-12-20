# Dhammapada pipeline v2

Rebuild from the project root, using Python 3.10+:

```sh
python scripts/ingest_bjt.py --fetch
python scripts/extract_graph.py
python scripts/verify_graph.py
python -m unittest discover -s tests -v
```

The pinned bilingual source has 423 numbered canonical verses and 10 unnumbered summary rows excluded from the index. The parser takes all 26 numbered chapter headings from the aligned source and checks consecutive Pāli/Sinhala numbers. `Verse` → `Vagga` `part_of` edges require both this reconstructed chapter membership and the unchanged bilingual verse receipt. The upstream range map resolves 409 verses. For Dhp 320–333, the index records `anchor_origin: bjt_heading_fallback`, `fallback_range: Dhp 320-333`, and the native BJT page/entry coordinates under Nāgavagga. The upstream range is intentionally null and no CST identifier is manufactured.

The lexicon covers 59 labels drawn from core teachings, figures, roles and images. Sinhala-script Pāli and Sinhala matching use normalized word-boundary prefix variants, with explicit compound or alternative forms where supported. Normalization is only for discovery and lexical checks; receipts must still exactly equal the original Pāli and Sinhala strings from the same hash-pinned verse. A bilingual mention attests matching forms in the two presented source rows, not equivalence of all glosses, clause alignment, sense disambiguation, or doctrinal proof. New synonyms should be evaluated without rewriting source lines. Old substring-based candidates are retained so the original cohort can be measured exactly instead of silently disappearing.

Directional assertions use verse-specific phrase rules, not co-occurrence: Dhp 5/354 `quells`, Dhp 21 `contrasts_with`, Dhp 35/282 `leads_to`, Dhp 277/278 `described_as`, and Dhp 338 `causes` (specifically craving's **unremoved latent tendency** and suffering recurring, not a claim about an isolated grammatical noun). They are readings of the cited verses, not universal or exhaustive definitions. Dhp 279's broad `dhamma → anatta` edge remains quarantined because its Sinhala rendering narrows the scope to five aggregates.

The tracked `graph/verification_report.json` gives counts without redistributing the texts. Local `graph/verified_graph.json` has exactly `{nodes, edges}`, only `verified` edges and their incident nodes. Review rows remain in `graph/needs_review.json`, never in the viewer export. Index and text-bearing outputs remain gitignored; the project's upstream notice does not grant Sinhala-text redistribution rights.
