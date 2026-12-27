# Therīgāthā editorial reading quality — verified v145

## Presentation-only localization

30 exact, previously verified editorial scope strings (26 citation references, verses 99–222) now have Sinhala editorial explanations, across `thig-5`, `thig-6`, `thig-7` and `thig-8-11`. This reduces the unlocalized Therīgāthā scope inventory from 75 to 45. Twenty-nine existing qualifier renderings remain in place; the second Sakulā predicate had no separate recorded qualifier, which remains unchanged. No canonical passage, quotation, relation, receipt ID, source locator, condition, matching rule or verification threshold is edited. English remains unchanged; Pāli retains explicitly disclosed original English editorial notes rather than masquerading as Pāli source material.

The scope pairs were reviewed directly against the exact pinned bilingual rows. In the second read, seven wording adjustments were made: both Sakulā entries retain the specific *sikkhamānā* training stage; the removed dart is expressed as a state, not additional agency; Gotamī's contact with cessation is described as knowledge rather than physical contact; Cālā's penetration preserves the doctrinal register; ethical conduct and faculty restraint remain paired; and Vaḍḍha's mother's meditation preserves heedfulness. These are modern editorial explanations, not replacement BJT translations.

The regression binds each localized key to the unchanged reviewed fingerprint and exact graph edge, checks SI/EN/PI behavior and condition counts, and rejects altered unknown keys. The existing actual SVG fallback browser test adds four exact source receipts covering the four physical packs, in all three languages at desktop and mobile sizes.

## Targeted bilingual quarantine review (no promotion)

The v144 inventory holds 660 Therīgāthā candidates (659 one-sided bilingual mention mismatches and one reviewed lexical sense overlap). The following nine candidates, taken from the same verified corpus, are deliberately held. This is a contextual triage sample; it is not an unbiased precision/recall estimate or proof of a corpus-wide error rate.

| Receipt | Candidate | Assessment |
| --- | --- | --- |
| `thig103.1#s03` | `bhikkhu` | Feminine monastic term in context; do not collapse a nun into the canonical monk entity. |
| `thig103.1#s04` | `dhamma` | Potential lexical recall variant: the paired translation uses the plural/common Sinhala form. Retain until verified under a scoped, negative-tested matcher. |
| `thig103.2#s05` | `nibbana` | The Pāli describes the extinguished state; the Sinhala explains it with a more specific nirvana expression. Keep held under the lexical rather than semantic gate. |
| `thig103.2#s05` | `sati` | Sinhala cooling/being cooled is not mindfulness; probable prefix overlap. |
| `thig103.2#s05` | `training` | The Pāli binding term refers to bonds in this context, not disciplinary practice. |
| `thig103.3#s03` | `dukkha` | Potential lexical recall variant of the qualified inflected/compound term for suffering; not a justified global substring rule. |
| `thig103.3#s03` | `sukha` | Paired Sinhala compound explicitly denotes monastic happiness, here negated. Potential scoped lexical recall improvement; retain polarity and do not add a positive semantic edge. |
| `thig103.4#s04` | `appamada` | Adjectival inflection on both sides, possible lexical recall gap. Hold pending separate matcher evaluation. |
| `thig103.4#s05` | `magga` | The Sinhala explanation specifies path-wisdom; the corresponding Pāli sentence does not explicitly name the path. Keep quarantined. |

No changes to the existing quarantine array or verified graph. The sample contains nine candidates across six receipt references; classifications support future narrow lexical review only. Do not generalize these to corpus-wide performance metrics.

- 2026-12-27T02:13:18.500593+00:00: Site v145 [PR #53](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/53), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52041934723). 30 additional Sinhala Therīgāthā explanations (26 receipt refs), 29 original conditions retained; remaining scope gap 75→45. Nine held candidates reviewed, none promoted. Corpus unchanged: 28,838 links,1,134 claims,15,921 receipts,191 canonical concepts,190 hubs,94 packs/13 books. 686 tests,398/398 live MCP,783 receipt occurrences,192 aliases,313 routes; Worker766,294 B gzip (+1,368), Web24,378/MCP16,924 B. Exact native viewport/locale and fallback CI passed. Public managed browser SVG fallback: SI/EN/PI thig103.7#s03 Path quells Lust (Sakulā); exact kn-thig/14-3/pali and /sinh links, correct first passage ordering SI versus EN/PI, rendered Pāli UTF-16 length78/FNVd546d371 and Sinhala104/cb62f7e9 matched pinned source; 1363/1363 width, Sinhala new scope and original qualifiers visible, EN original and PI explicitly labelled original editor note. Public native WebGL unavailable; native main CI passed. Rotation3→0; next kn-mn-5. 
