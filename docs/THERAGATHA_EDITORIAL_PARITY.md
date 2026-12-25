# Theragāthā: Sinhala editorial scope parity, first tranche
Presentation-only localization of 30 exact existing editorial scope keys, covering verses from the one-verse chapter through the sixteen-verse chapter. No source quotations, graph claims, anchors or gates are changed.

| Coverage | Before | Candidate |
|---|---:|---:|
| Theragāthā editorial scopes localized | 54/148 | 84/148 |
| All indexed editorial scope occurrences localized | 699/1062 | 729/1062 |
| Remaining Theragāthā notes | 94 | 64 |

The translations distinguish Pāli wording from Sinhala glosses, preserve directional relations and stated qualifications, and leave the exact original English key and source receipts unchanged. Review includes the sensual-pleasure qualification in verse 93, the distinction between impermanence as an interpretation and an exact Pāli word in verse 121, the Sinhala explanatory gloss in verse 492, and the Sinhala restriction to the three planes in verse 678. An independent second-pass AI review checked all 30 against the existing paired BJT receipts and original English scopes. One meaning-clarity correction (verse 663, emotional steadiness rather than bodily height) and one wording correction (verse 672) were applied. This is not human linguistic certification. Untranslated and amended keys remain in the separate optional original lane. Pāli mode retains source-first ordering without fabricated Pāli editorial prose.

No new corpus or queue leaf is completed. Release status is recorded only after exact CI and live verification.

## Bounded bilingual review sample
Deterministically selected five verified lexical mentions and five held lexical candidates in Theragāthā by ascending SHA-256 of `thag-v136-audit|<sutta_ref>|<target_id>`. This ten-item sense check is exploratory, not a population precision/recall estimate. No promotions or verifier changes.

| Status | Ref / target | Judgment |
|---|---|---|
| Verified | thag70.1#s32 / bhikkhu | Supported: monk community in both witnesses |
| Verified | thag1.46#s01 / saddha | Supported: faith preceding going forth |
| Verified | thag20.5#s21 / contact | Supported: sensory contact, not ordinary touching |
| Verified | thag20.2#s21 / sukha | Supported: happiness; Sinhala specifies Nibbāna happiness |
| Verified | thag6.12#s05 / tanha | Supported: craving for taste |
| Held | thag2.39#s01 / elephant | Possible false negative: elephant-neck compound, Sinhala specifies elephant; retain for matcher review |
| Held | thag2.44#s02 / sacca | Warranted hold: crops, not truth |
| Held | thag70.1#s56 / dhamma | Warranted hold: present-life idiom, not doctrinal teaching |
| Held | thag3.3#s03 / dukkha | Possible false negative: Sinhala compound denoting suffering in saṃsāra |
| Held | thag20.7#s18 / nonclinging | Warranted hold: Sinhala witness visibly incomplete; cannot assert bilingual attestation |

Five sampled verified mentions supported, two held candidates merit later morphology review, three holds warranted. Original receipt locators, quotes and all quarantine classifications remain unchanged.

- 2026-12-25T16:42:44.423347+00:00: Site v136 [PR #44](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/44), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51815157834). 30 independently AI-reviewed Sinhala scope notes; Theragāthā 54/148→84/148, all 699/1062→729/1062. Ten-item sense audit (5 verified supported, 2 possible false negatives, 3 warranted holds), no promotions. Source, report, 27,792 links, 1,062 semantic claims, 15,634 receipts and 178 hubs unchanged. 645 local checks, 369/369 local/live MCP, 168 aliases, 301 routes; Worker 750,962 B gzip (delta +3,478), Web23,118/MCP15,585 B. 295 unchanged assets; only manifest/vendor swap. Rotation3→0; no corpus leaf changed. [Review](THERAGATHA_EDITORIAL_PARITY.md).
