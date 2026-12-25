# Eighth canonical-headword expansion (verified live)

This ontology-only update uses the same pinned 14,543 bilingual receipts, 88 physical collections, and 12 canonical books. No new source or corpus records; no prior edge or receipt may change. Independent whole-token and contiguous phrase matches preserve the bilingual gate. These are lexical attestations, not inferred doctrinal equivalencies, and an attested word in reported or rejected dialogue does not endorse the speaker. Verification metrics describe yield, not measured precision/recall.

| ID | Headword (Romanized Pāli) | Reviewed paired candidates | Scope |
|---|---|---:|---|
| `wise_attention` | yoniso manasikara | 8 | Complete wise-attention phrase, not generic wisely. |
| `unwise_attention` | ayoniso manasikara | 2 | Complete unwise-attention phrase, not general foolishly. |
| `mental_proliferation` | papanca | 13 | Mental proliferation, not the homographic drinking phrase. |
| `non_proliferation` | nippapanca | 1 | Explicit absence of proliferation rather than an inferred synonym. |
| `spiritual_urgency` | samvega | 11 | Spiritual urgency; ordinary fright, shock and simile quarantined. |
| `seclusion` | viveka | 36 | Explicit seclusion including attested compounds; a mention does not endorse dialogue. |
| `knowledge_vision` | nana dassana | 2 | Explicit knowledge and vision; distinct from compound liberation-knowledge-and-vision. |
| `brahmavihara` | brahmavihara | 1 | Named Brahmavihāra; not inferred from immeasurables or individual qualities. |
| `ending_taints` | asavakkhaya | 15 | Explicit taint exhaustion; distinguish mention in negative construction from attainment. |
| `sensual_craving` | kamatanha | 2 | Named kāmataṇhā, distinct from sensual lust and broad craving. |
| `craving_for_becoming` | bhavatanha | 7 | Named bhavataṇhā, never match inside vibhavataṇhā. |
| `craving_non_becoming` | vibhavatanha | 1 | Named vibhavataṇhā; distinct from craving for becoming. |


## Receipt and sense policy

- Exact complete BJT Pāli and Sinhala receipts remain independently fingerprinted.
- The three named types of craving in Itivuttaka 58 remain distinct; craving for non-becoming cannot accidentally match craving for becoming.
- Wise attention requires the explicit mental-attention phrase, never the bare adverb.
- Mental proliferation does not match the homographic drinking phrase. Spiritual urgency in ordinary fright, narrative shock or simile is quarantined with explicit receipt IDs.
- Seclusion, ending of taints and proliferation may occur in negative contexts. A mention is not an assertion of attainment.
- The eightfold path and other historical ontology releases retain their original exact receipt/edge regression digests.

The six new directed claims have separate BJT fingerprints, narrowly scoped editorial conditions and Sinhala editorial wording. Verified live after full corpus verification, feature/PR/main CI, asset budgets and actual live grounding.

Independent bilingual sense review: all 12 paired-headword sets and all six directed claims checked with no definite new false-positive lexical sense. The seclusion wording in `thig102.7#s01` is Māra's rejected advice, and `jat1.61#s61` is narrative character dialogue; both are lexical mentions only. The urgency described in `pv4.1#s51` motivates giving in response to suffering, not meditation attainment. The scoped `snp4.7#s09` claim refers to nearness to Nibbāna with training and absence of conceit, not guaranteed realization by solitude. These independent observations authorize no additional claims.

- 2026-12-25T08:12:31.184955+00:00: Site v131 Ontology depth ([PR #39](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/39), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51751767436)). 12 new canonical headwords, 99 exact paired mentions and six scoped semantic claims; 59 quarantined. 155 canonical, 26,220 verified/1,037 semantic/14,543 unchanged receipts/167 hubs/88 packs/12 books, all prior 26,115 edges preserved. 621 local checks, 349/349 grounding (local and live), 156 ranked aliases, 295 verified routes; Worker 738,660 gzip bytes (delta +1,049), Web22,379/MCP14,951. No queue leaf changed; rotation2→3. [Ontology scope](ONTOLOGY_155_REVIEW.md).
