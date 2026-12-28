# Mahāniddesa: Purābhedasuttaniddesa (chapter 10)

## Source and scope

- Pinned Path Nirvana BJT `public/static/text/kn-mn-6.json`, commit `0e53332d94648a5a9a57c2cf54fa3dfd22556486`; SHA-256 `2514ab35601c72e33a1ac4e57e10c3f28b4ba6ecbda486063f23a5d52e0d9c6a`.
- Publisher native opening 61:5, section 1 receipt 61:8, section 14 final exposition 91:2; chapter colophon 91:5 and chapter 11 boundary 91:7 excluded.
- Native coordinates are zero-based file page and entry, not printed page or CST identifier. The fourteen numbered exposition sections are not independent suttas.
- 105 verified pair candidates: 14 root verses, 6 fully paired quoted verses, 85 exposition paragraphs. Exclude 14 abbreviated recitations and 14 speaker/attribution markers. No artificial alignment or text reconstruction.
- The exact row/boundary witness is `4ffec6beafbdd426b26fccf6aed38d9939be82e59910d419562e9db92838d6b4`; Python and browser validate the same irreversible SHA-256. All source passages remain upstream; public graph contains only metadata and fingerprints.

## Semantic review

Twelve receipt-fingerprinted, scoped claims in eight actual bilingual rows with complete editorial conditions:
- Anger may manifest in verbal or bodily misconduct; the text describes varying degrees, not an inevitable causal sequence (`mnd10.3#s03`).
- Knowledge described as burning anger, restlessness, craving, the enumerated bonds, and miserliness; the completed abandonment context is essential (`mnd10.3#s04`, `mnd10.3#s07`, `mnd10.9#s04`, `mnd10.10#s04`, `mnd10.13#s02`).
- The explanation of considered speech explicitly connects discernment with avoidance of badly spoken words (`mnd10.3#s07`). Sixfold equanimity is coupled with mindfulness and clear comprehension, not generating lust at agreeable sight (`mnd10.8#s02`).
- The arahant's senses remain functional but restrained, and Dhamma is explicitly taught for restraint (`mnd10.8#s04`). No claim that sense perception disappears or hearing alone completes practice.

## Design decisions and alternatives

- **Source roles:** Preserve fully translated quoted verses as quotations, not additional roots; hold abbreviated recitations rather than invent full translations. Hash the complete row and boundary ledger rather than copying any Pāli/Sinhala marker into published code.
- **Ontology:** Reuse existing 214 canonical concepts; keep explanatory context on edges instead of new phrase nodes. Distinguish wisdom in a completed liberation context from ordinary intellectual learning, and sixfold equanimity from a neutral feeling.
- **Lexical review:** Hold the false path match from words for concord (`mnd10.3#s08`), object-of-craving and unruly-quality usages of dhamma (`mnd10.7#s05`, `mnd10.14#s05`), and the mixed technical meaning in `mnd10.6#s04`. Keep the separately explicit Teaching usage at `mnd10.8#s04`. Never broaden the lexicon to force promotion.
- **Scope restraint:** Do not turn a negative description, a conventional simile, or a Sinhala-only explanatory identification into a universal positive causal claim.
- **Reading interface:** Preserve the existing three-language receipt display, with English editorial original explicitly labeled in Pāli mode. Add exact Sinhala editorial keys rather than machine-translating source passages.
- **Verification:** Independently pin both boundaries, original paired rows and old graph/quarantine projections. Keep the prior receipt-readiness acceptance fixture, all budgets, exact source checks and native UI gates.

## Candidate totals (before release)

105 new exact receipts, 382 verified links (251 lexical mentions, 12 semantic claims, 119 structural connections), 276 held candidates (272 bilingual mismatches, three reviewed sense overlaps, one reviewed ambiguous sense). Total 30,277 verified links, 1,224 semantic claims, 16,341 receipts, 18,314 nodes, 214 canonical concepts, 199 cross-text hubs, 100 physical packs in 13 books. All prior verified and quarantined evidence must remain byte-identical under projection; no release claim until hosted gates pass.


## Hosted regression follow-up

The initial hosted native test failed in the fallback receipt fixture, not native rendering: `mnd10.8#s02` (`upekkha restrains lust`) was requested with the causal filter because the fixture classified every predicate except `quells` as causal. The production filter correctly excludes restraint from causal and includes it in release. Preserve the exact claim, receipt, all prior fixtures, and both filters. Explicitly enumerate the fixture's expected relation family, assert inclusion and exclusion against the production filter before Chromium, and add a unit regression. The new `--fixture-only` preflight checks independently selected edges, canonical endpoints, scope keys and filter membership without claiming browser verification. The full native 3D and fallback browser gates remain mandatory. The earlier hosted run passed native viewports/languages, search, persistent scene, and deferred receipt smoke; the corrected exact candidate still needs all hosted gates before merging.
