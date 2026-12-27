# Scholarly trust and responsible use

Tipiṭaka Cosmos is an editorial research aid for selected collections of the Buddha Jayanthi Tipiṭaka (BJT), not a critical edition, translation authority, historical atlas, or doctrinal adjudicator.

## What can be checked?

| Relationship | Evidence and limit |
|---|---|
| Structural membership | Exact native BJT heading/row alignment. A navigation edge is not a doctrinal claim. |
| Lexical mention | A reviewed bilingual matcher attests the headword in context. It does not establish a causal relationship or equivalence. |
| Semantic claim | A directed editorial reading of a particular bilingual receipt, subject to its conditions. Reviewed fingerprints bind the reading to the exact source. It is neither a statement of unique interpretation nor a historical assertion. |
| Summary filament, grouped count, path | A view of underlying verified edges. Inspect each supporting edge and its conditions. Browsing backwards does not reverse a predicate. |

## Edition, coverage and receipts

- [Verification report](../graph/verification_report.json): exact pinned upstream commit and file hashes, accepted relations, quarantine reasons, collection-level coverage, semantic-claim counts and integrity audit. It describes the **candidate data**.
- [Ingestion queue](INGESTION_QUEUE.json): indexed portions and pending corpus units. A canonical book name need not indicate a complete book. Use its separate physical shard scope, exact references and source notes; consult latest-release metadata for what was actually deployed.
- Receipt IDs identify project records, not necessarily printed canonical verse numbers. Native BJT start/end anchors and optional language-specific row coordinates provide the exact source location. Numbering systems and native crosswalk fallbacks are documented in the report rather than silently treated as interchangeable.
- Both citation links are source locators. In the viewer, the original source bytes are fetched and digest-checked separately. If the source cannot be reached or checked, the inline quote is unavailable; this does not invalidate or fabricate a stored receipt. Local verification requires the exact pinned files.
- Zero isolated nodes does not imply a single connected graph, or a forward-directed path between any two concepts. Consult the integrity audit’s weak-component counts and use only verified paths; lack of a path is not a doctrinal contradiction.
- Zero results only mean no verified result in the indexed and queried scope. Quarantined candidates, unscanned collections, nonmatching inflections and uncertain senses are not evidence of textual absence. Yield is not measured recall/precision.

## Narrative and speech review

The canonical corpus contains different voices and literary contexts. Presence in a canonical book does not imply that all narrative remarks are the Buddha's own teaching, that a character's speech is endorsed, or that described events are historical facts.

The deliberately small, quote-free [claim context register](../graph/claim_genre.tsv) annotates exact existing semantic edges where narrative character speech was independently identifiable in the pinned bilingual row and the existing reviewed scope. It records receipt/source/target/relation identity, speaker, context, receipt fingerprint, editorial-scope fingerprint and a short reviewer note. Both fingerprints are SHA-256 of UTF-8 canonical compact JSON arrays, respectively `[Pāli, Sinhala]` and `[editorial_scope, editorial_conditions]`. CI revalidates the register after the verified graph is rebuilt. Changes to the source or editorial scope invalidate the annotation until re-reviewed.

There is **no automatic genre classification** by book, token, speaker name or inferred allegory. Unlisted edges are unclassified, not doctrinal by default. The initial examples address scoped speech in Vessantara; they do not generalize to every Jātaka or assert that its events occurred. The register is editorial metadata only, not part of graph counts, API contracts, or the public graph bundle. It does not create, remove or verify edges.

## Reporting concerns

Open a GitHub issue for non-sensitive citation or editorial concerns. Include the exact receipt ID, relation and expected/observed behavior, the language, build/release if known, and a short explanation. A locator or link is preferable to pasting source paragraphs. Report suspicious misalignment, inaccurate source attribution, unsupported scope or conditions, inaccessible receipt states, and missing localization independently of stylistic preferences. Keep uncertain readings unresolved until reviewed; a proposal is not a verified correction.

For vulnerability reports or accidental private material exposure, follow the repository's [security guidance](../.github/SECURITY.md); don't put sensitive details or raw data in a public issue.

## Reuse

The upstream BJT Pāli has its own notice; the Sinhala translation is not granted the same reuse rights. Attribution does not automatically grant permission to redistribute either the original files or derived quote-bearing datasets. The application retrieves pinned originals for reading; public artifacts are quote-free. Romanized aliases and editorial labels assist discovery and are not source quotations. Font licences are stored separately. No repository-wide source/data licence claim is made here; confirm the applicable rights of the relevant component before redistributing.
