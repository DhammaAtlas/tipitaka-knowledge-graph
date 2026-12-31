# Nineteenth ontology expansion: 271 canonical headwords (candidate)

Eight separately named worldly and bodily conditions: gain (lābha), loss of gain (alābha), social standing (yasa), disrepute (ayasa), blame (nindā), praise (pasaṃsā), health (ārogya), illness (byādhi). Full existing 110-pack scan, no new corpus or source locator. The prior 34,335 verified edges, 24,341 held candidates and 17,510 paired receipts survive exact projection.

## Review and design decisions

- **Chosen:** six additional worldly conditions alongside the existing happiness and suffering concepts, plus health and illness, using distinct stable IDs. Alternative: create an eight-worldly-conditions composite and duplicate happiness/suffering, or treat reputation as identical to praise. Neither is necessary: each headword has independent lexical evidence.
- **Chosen:** the cited Attadaṇḍa verse (mnd15.3#s10) explicitly characterizes all six worldly conditions as impermanent; the exposition at mnd15.4#s02 expressly contrasts loss/gain, disrepute/social standing, blame/praise and illness/health. These give ten distinct scoped relationships from two native receipts, not ten independent textual witnesses. Alternative: assert a universal causal law or add the parallel Jātaka recitation as duplicate evidence; rejected.
- **Chosen:** exact normalized Pāli and Sinhala tokens, including formal BJT forms; negative forms such as alābha and ayasa are not matches for the positive stems. Alternative: broad substring matches or Pāli/Sinhala-only promotion would raise apparent coverage but confuse relative pronouns, sleep, and unrelated compounds.
- **Chosen:** use “social standing” for yasa, distinct from kitti (fame or reputation in the narrower sense). Seven exact bilateral proper-name, palace-name, retinue and pride passages are quarantined. Romanized search aliases aid discovery but never certify a relationship.
- **Chosen:** preserve prior graph, held candidates and index via independent exact fingerprint projections; retain older assertions and project only the eight new endpoints from historical fixtures. No weakening of verification gates.
- Editorial scope is separately translated into Sinhala. No Pāli editorial translation is invented; the original evidence remains the same BJT pair.

| Headword ID | Verified lexical occurrences | Quarantined candidates |
|---|---:|---:|
| blame | 30 | 82 |
| disrepute | 12 | 23 |
| gains | 69 | 52 |
| health | 11 | 48 |
| illness | 15 | 8 |
| loss_of_gain | 24 | 11 |
| praise | 49 | 52 |
| reputation | 67 | 173 |

Deterministic verifier: 34,622 verified links (+287: 277 lexical matches, 10 fingerprinted semantic claims); 1,429 semantic claims; 17,510 exact receipts unchanged; 271 canonical concepts; 24,790 held candidates (+449, including 7 sense-overlap holds). Integrity audit passed. Exact branch, PR, main, budget and deployment checks remain mandatory; this is a candidate review, not a statement that the release is live.
