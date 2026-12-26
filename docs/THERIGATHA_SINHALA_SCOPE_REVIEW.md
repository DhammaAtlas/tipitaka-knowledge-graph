# Therīgāthā editorial explanation localization — v140 candidate

This is a presentation-only review. The 20 new Sinhala explanations correspond to exact already verified scope keys in the opening Therīgāthā verses through verse 97, with their existing 20 Sinhala qualifier renderings retained. No BJT wording, source locator, semantic relation, qualifier in the underlying graph, or verification rule is edited. The English explanation remains available in English; Pāli mode retains the explicit original-editorial-language disclosure rather than falsely presenting a modern paraphrase as canonical Pāli.

- Scope coverage: 95 verified Therīgāthā semantic edges had no Sinhala editorial scope rendering before this pass; 75 remain afterwards (20 newly localized).
- The targeted 20 records span 19 individual citation references. Read the original paired evidence via each existing receipt rather than treating these explanations as quotations.
- Regression: Latin script leakage is not a measure of Pāli accuracy; check Sinhala script, exact paired IDs, equality of original qualifiers, unchanged evidence payload and EN/PI handling. Unknown altered keys remain undisplayed.

## Targeted quarantine audit (no promotions)

The six physical Therīgāthā shards have **660 held candidates**: 659 bilingual mention mismatches and one reviewed lexical sense overlap. These are candidate counts, not a measured precision or recall rate; a representative four-candidate check does not constitute a gold-standard sample.

| Receipt | Held target | Assessment |
| --- | --- | --- |
| thig101.1#s01 | sukha | Potential lexical recall gap: native Pāli initial syllable contains formatting delimiters; Sinhala denotes comfortable living. Review formatting normalization independently before changing the matcher. |
| thig101.1#s01 | magga | A path-stage explanation occurs in the Sinhala gloss, not the corresponding Pāli wording. Keep quarantined under the strict bilingual lexical rule. |
| thig101.1#s01 | sensual_lust | Sinhala gloss specifies sensual lust while the Pāli uses the broader lust term. Keep the more specific headword held. |
| thig106.4#s01 | spiritual_urgency | The shock described in this family narrative is not automatically the technical spiritual-urgency sense. Retain the reviewed-sense quarantine. |

No candidate was promoted, and neither global thresholds nor local rules were relaxed. A future ontology/semantic slot can evaluate formatting-aware lexical probes against negative controls separately.

Independent bilingual reading compared all 20 scope pairs against exact BJT Pāli and Sinhala receipts, found no material fidelity errors, and corrected the Sinhala rendering of Mittākāḷī to preserve the retroflex consonant.

## CI transport reliability follow-up

The initial feature check and its single identical retry both stopped before corpus processing with upstream HTTP 503 (`Backend.max_conn reached`); the original PR check succeeded. The source fetcher now retries only 502/503/504, at the same pinned URL, after bounded delays of 2, 8 and 20 seconds. A final failure remains fatal. Authentication/access errors and hash mismatches fail immediately; bytes are saved only after the same SHA-256 validation. The tests cover exact recovery, exhausted retry, 401/403/404/429 refusal, and wrong-body rejection. No change was made to the BJT pin, expected bytes, or graph verification.

- 2026-12-26T18:34:01.143804+00:00: Site v140 [PR #48](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/48), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51986972658). 20 new Sinhala Therīgāthā editorial scopes, 20 existing conditions retained; scope gap 95→75. Four held examples reviewed, none promoted. Bounded retry for 502/503/504 with exact same immutable source and hash, no bypass. Corpus unchanged 28,398 links/15,817 receipts, 179 canonical. 664 local checks, 378/378 MCP, 180 aliases, 307 routes; Worker 759,103 B gzip (+1,857), cores unchanged. Rotation 3→0. [Review](THERIGATHA_SINHALA_SCOPE_REVIEW.md).
