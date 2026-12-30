# Jātaka: complete Sinhala editorial scope coverage (v172 candidate)

Exact base: `136fd79d455879dd3e52457d9e9287bf68284457` (v171).
Presentation-only upgrade; no corpus leaf is added, and no semantic or lexical
candidate is promoted.

| Existing verified scope coverage | Before | Candidate | Still unlocalized |
|---|---:|---:|---:|
| Jātaka | 347/372 | 372/372 | 0 |
| All canonical books | 1190/1389 | 1215/1389 | 174 |

The remaining 25 scopes concern Sāma and Nimi (11 and 14 relationships).
Each exact directed triple is checked against its reviewed fingerprinted rule
and bilingual receipt. The original English explanations, conditions,
Pāli and Sinhala receipts, range anchors, and source fingerprints are unchanged.
See `web/src/jat-final-editorial-si.test.mjs` for the exact identity list.
Nimi 4850–4851 remains a single paired receipt. Distinguish narrative speaker
attributions from independent historical claims, conditional advice from
guarantees, and the Sinhala explanatory gloss from literal Pāli equivalence.

## Quarantine triage (read-only)

24,157 held items across the graph; Jātaka 6,930, including Sāma 110 and
Nimi 166. Of the 6,930 Jātaka holds, 6,812 are unmatched bilingual mentions and 118 are reviewed lexical sense overlaps. The two chapters have 272 unmatched and four overlaps. Top Jātaka targets: truth 660, mind 629, wisdom 330, giving 310,
path 291. These are candidate counts, not false-positive rates.
Six inspected examples remain held:

| Receipt / target | Review disposition |
|---|---|
| jat221.3#s4619 / citta | Sinhala uses a verb for thinking; Pāli does not explicitly name mind. |
| jat221.3#s4622 / kusala | Skill in archery, not necessarily wholesome conduct. |
| jat221.3#s4622 / elephant | Pāli nāga is polysemous; this passage describes an elephant, but a context-specific rule needs negative examples before promotion. |
| jat222.4#s4743 / panna | Wise and discerning person; not an explicit standalone occurrence of wisdom. |
| jat222.4#s4744 / punna | Sinhala adds a merit gloss to the question comparing fruit of gifts and holy life. |
| jat222.4#s4744 / sacca | The passage compares practices and their fruit, not a teaching about truth. |

No change to lexical aliases or gates. This small nonrandom sample does not
estimate precision, recall, or the number of avoidable errors.

## Design and alternatives

- Complete both related narrative chapters and the entire indexed Jātaka
  scope cohort rather than scatter a few renderings across books.
- Translate editorial qualifiers independently from canonical text; reject
  replacing BJT lines or silently treating the story as historical testimony.
- Keep Pāli mode's explicitly marked original editorial English, not an
  unsupported Pāli translation. Keep existing Sinhala conditions intact.
- Match exact scope strings and directed triples; reject broad keyword fallback.
  Existing unknown-scope fallback and earlier Petavatthu cohort are checked
  by tests. No graph schema, MCP contract, or public raw text changes.
