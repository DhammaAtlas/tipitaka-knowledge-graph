# Seventeenth ontology expansion: 255 canonical headwords (candidate)

Twelve independently named doctrinal headwords: five forms of miserliness and seven recollection practices. No new corpus leaf, source, receipt or locator changes. Each of the 106 indexed physical packs is rescanned with the complete bilingual inventory.

## Review and design decisions

- **Chosen:** distinguish the five explicitly enumerated forms of miserliness (dwelling, family, gains, praise/qualities, and teaching) at mnd2.3#s05. **Alternative:** collapse all forms into generic miserliness, or infer five causal edges. The first loses the named categories; the second is unsupported. The graph uses scoped `described_as` relationships only. The English vaṇṇa label allows praise or qualities without claiming that this excerpt settles its detailed sense.
- **Chosen:** model recollection of Buddha, Dhamma, Saṅgha, virtue, generosity and deities, plus mindfulness of death. **Alternative:** map all occurrences to generic mindfulness or add every possible meditation object. The source specifically names these practices at mnd1.3#s11 as ways of being mindful; the conditions edges express that limited scope, not guaranteed liberation or exclusivity. Death recollection accepts the explicitly attested maraṇasati and maraṇānussati variants.
- **Chosen:** use only independently attested full tokens; hold omitted repetitions, one-sided abridgements and general terms. **Alternative:** automatically expand abbreviations or use broad substrings, which would create apparently bilingual claims without paired text. In mnd1.3#s05 generosity recollection is named in Sinhala but abbreviated on the Pāli side; it remains held.
- **Chosen:** preserve exact prior graph and quarantine fingerprints by projecting out only these twelve headwords. **Alternative:** re-record historical digests or weaken counts; rejected. Existing receipt index is byte-identical to v166. Search aliases do not confer evidence status.
- Perception of impermanence already has a contextual node and a verified claim; do not mint a competing ID during this expansion. Promotion of that existing node deserves its own scoped review.

The candidate will be published only after feature, PR and exact-main CI, immutable asset, Firebase and live MCP gates. No original text is included in this note or the public assets.

| Headword ID | Bilateral mention candidates | Single-language candidates |
|---|---:|---:|
| dwelling_miserliness | 6 | 3 |
| family_miserliness | 2 | 4 |
| gain_miserliness | 2 | 4 |
| praise_miserliness | 2 | 4 |
| teaching_miserliness | 4 | 2 |
| recollection_buddha | 4 | 0 |
| recollection_dhamma | 4 | 0 |
| recollection_sangha | 4 | 0 |
| recollection_virtue | 4 | 0 |
| recollection_generosity | 3 | 1 |
| recollection_deities | 4 | 0 |
| mindfulness_death | 3 | 1 |

Candidate scan: 42 bilateral mentions, 19 one-sided candidates and 12 reviewed semantic candidates. The five miserliness terms are named in full in two expositions, while other passages omit or abridge individual categories on one language side. The recollections are attested in Mahāniddesa; the expansion does not claim cross-book attestation for any new headword unless independently matched.

Verifier result: **33,139 verified links** (+54: 42 lexical attestations, 12 semantic claims), 1,350 semantic claims, 17,185 exact bilingual receipts (unchanged), 19,319 connected nodes, 206 cross-text hubs, 255 canonical and 82 contextual nodes, 23,477 held (+19). Integrity audit passed. All 28 pinned source hashes and the processed index were rechecked; projection of candidate nodes and edges to v166 is byte-identical. These are local verification results, not a deployment declaration.
