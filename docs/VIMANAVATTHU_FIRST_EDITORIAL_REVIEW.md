# Vimānavatthu: first four collections' Sinhala editorial parity (v176 candidate)

Exact released baseline `b27d31a83d88ff77bbfcd88cd99bb5dbbd64b4ca` (v175).
Presentation only. No source, graph, receipt, quarantine, corpus queue or
MCP assertion changes.

| Existing verified editorial scope coverage | Before | Candidate |
|---|---:|---:|
| First Vimānavatthu collection | 1/9 | 9/9 |
| Second collection | 0/8 | 8/8 |
| Third collection | 0/10 | 10/10 |
| Fourth collection | 0/13 | 13/13 |
| Entire indexed corpus | 1255/1429 | 1294/1429 |

39 previously untranslated editorial annotations are now rendered in Sinhala.
Their 38 already-localized editorial conditions are retained byte-for-byte;
no new condition text is needed. English retains the original reviewed scope,
Pāli retains the explicitly marked English scholarly annotation rather than
an invented Pāli translation. BJT Pāli and Sinhala receipt bytes and
locators remain exact. 135 reviewed scopes elsewhere still lack Sinhala
annotation, and are explicitly marked as originals. The remaining
Vimānavatthu scope work is vv-5 (12).

Each directed triple and exact bilingual fingerprint is independently replayed
in `web/src/vv-first-editorial-si.test.mjs`, with language, unknown-scope,
and condition preservation checks. A before/after test across the complete
1,429-claim inventory confirms that only the 39 selected Sinhala display
scopes changed; every other EN/SI/PI display field is identical.

## Quarantine triage (read-only)

890 held candidates from the first four physical packs: 889 unmatched
bilingual mentions and one reviewed lexical sense overlap. Top candidate
targets: merit 153, truth 150, deva 65, mind 61, monk 44. These counts
are not errors, rates or doctrinal coverage. Six manually inspected examples:

| Receipt / target | Disposition |
|---|---|
| vv1.1#s02 / punna | Sinhala explains the question about cause as merit; no matching Pāli headword. |
| vv1.5#s10 / kamma | Sinhala expands the restrained recipient's conduct; Pāli does not independently name kamma. |
| vv3.6#s24 / dhamma | Pāli proclaims Dhamma; Sinhala specifies the path to Nibbāna. Keep the lexical candidate held separately from the scoped verified relation. |
| vv3.6#s24 / panna | Sinhala uses an explanatory expression of illumination of knowledge; the distinct Pāli wisdom headword is absent. |
| vv4.1#s02 / sukha | Sinhala explicitly supplies a pleasant grove gloss; no matching Pāli happiness term. |
| vv4.12#s13 / spiritual_urgency | Both spellings occur, but the context is astonishment/fear about an unknown forest resident, not independently spiritual urgency. |

All 24,790 held items unchanged. No promotions, no precision/recall estimate
from a small nonrandom sample, no altered or broadened lexicon.

## Design decisions and alternatives

- Chose a contiguous four-collection cohort rather than scatter partial
  annotations among several unrelated books. This makes the reader
  complete for a predictable scope and leaves the twelve in the fifth
  collection as a clear next cohort.
- Preserve the existing Sinhala condition renderings instead of adding
  duplicate or conflicting paraphrases. Only the new exact scope
  dictionary is imported in production.
- Preserve conditional speaker attributions, narrative imagery and BJT
  Sinhala gloss boundaries; reject universal causal claims or
  unmarked historical conclusions from the narratives.
- Keep unknown editorial originals visible as explicitly marked English
  rather than hiding them or substituting a guessed Sinhala summary.
- Match exact scope strings and directed triples; no fuzzy fallback,
  graph schema or source query changes.

Candidate totals: 34,622 verified links; 1,429 semantic claims; 17,510
exact paired receipts; 271 canonical concepts; 245 cross-text hubs;
24,790 held. Full CI, web, MCP, budget and live publication checks remain
mandatory before release.
