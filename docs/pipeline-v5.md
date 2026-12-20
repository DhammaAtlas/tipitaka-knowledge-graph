# Dhammapada + Udāna local pipeline

Run the existing ingestion, extraction, and verification commands. Ingestion now downloads two [Path Nirvana BJT source files](https://github.com/pathnirvana/tipitaka.lk/tree/0e53332d94648a5a9a57c2cf54fa3dfd22556486) plus the pinned common anchor table. Public GitHub stores only scripts, source-free scope notes and fingerprints, and counts. Raw source and evidence-bearing graph/index folders remain local as before.

## IDs and receipts

- `dhp1` … `dhp423`: canonical Dhammapada verse IDs; unchanged.
- `ud1.1` … `ud8.10`: canonical **whole sutta** nodes. An actual selected passage always has its own qualified ID, e.g. `ud1.1#s02`. The number after `#s` is the 1-based source-order count of exact paired BJT body rows in this sutta, not a canonical paragraph number across editions.
- The parser verifies matching numbered markers, paired headings, row shapes and 78 first-body anchors across 80 discourses. Ud 6.5 and 6.6 lack an upstream crosswalk and explicitly use native BJT title-to-first-body fallback. No new CST IDs are assigned. Eleven summary rows and two Sinhala-only editorial placeholders are excluded. Ordinary aligned Pāli prose/stanzas and Sinhala translation rows stay verbatim, including editorial punctuation/markup as stored; printed edition verification remains outside this digital pipeline.
- `graph/verified_graph.json` keeps the strict node and edge fields. Its additional `collections`, `anchors`, and `record_metadata` dictionaries identify text and exact anchor by receipt. All 1,041 approved paired records have structural links. A Udāna segment links to its canonical discourse; a discourse-to-vagga edge uses its first segment as the checkable anchor, not as a claim to quote the whole discourse. Named concept IDs shared across both texts are not cloned.

Udāna semantics are curated, citation-bound additions, not a comprehensive interpretation. A small cross-text lexical pass admits only explicit source-form matches in both languages for ten shared labels, including Citta; it is not exhaustive. The narrower graph favors demonstrable lines: the dependent-arising sequence in Ud 1.1, the Meghiya instructions in Ud 4.1, and the description of the unconditioned in Ud 8.3. The same exact-bilingual, hash-reconstructed evidence gate applies to both collections. For preexisting Dhammapada mentions, Deathless is recognized as Nibbāna at Dhp 21 and 114 only where explicit in the paired Sinhala, and effluent-free ones are recognized as arahants in Dhp 126 only where the translation explicitly says so. These contextual rules are not blanket synonyms.

Read [the source-free report](../graph/verification_report.json) for per-collection counts. Do not publish the local generated graph, normalized records, or corpus.
