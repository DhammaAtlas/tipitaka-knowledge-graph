# Petavatthu: complete Sinhala editorial scope coverage

UX/bilingual-quality candidate v168, based on exact verified main
`d744c70313d7eb33a1b26a8f7696bb815d058ace` (v167). No corpus unit is
added. Only the display of already verified editorial explanations is changed;
these Sinhala renderings are not new canonical quotations or interpretations
of uncertain candidates.

| Scope | Prior verified | Candidate | Remaining |
|---|---:|---:|---:|
| Petavatthu | 15/39 | 39/39 | 0 |
| All existing verified semantic explanations | 1127/1350 | 1151/1350 | 199 |

## Evidence review

Each of the 24 missing explanations was reviewed against its existing
fingerprinted semantic claim, the exact paired native receipt, and the
already translated editorial conditions. See
`web/src/pv-final-editorial-si.mjs` and its regression tests for the exact scope keys.
All 24 references are distinct, all conditions remain present, and English
and Pāli behavior is unchanged (Pāli view retains the explicitly marked English
editorial original rather than passing it off as Pāli).
Examples: Pv 2.9#s71 concerns the recipients' virtue, not a guarantee of fruit;
Pv 3.7#s07 is partial restraint, not approval of killing;
Pv 4.1#s80 is a conditional narrative statement, not an unconditional promise;
Pv 4.3#s49 distinguishes the canonical Deathless from the Sinhala gloss.
No source wording, anchor, edge, fingerprint, predicate, condition, or gate
is altered by the presentation dictionary.

## Quarantine triage (read-only)

Petavatthu has 951 held bilingual mentions; all are
`bilingual_mention_not_matched`. Top targets: merit 94, giving 75,
mind 75, kamma 65, truth 62, unwholesome 60. The full unchanged backlog is
23,477 held: 23,076 unmatched bilingual mentions; 305 reviewed sense overlaps;
48 title/name overlaps; 47 reviewed ambiguous senses; one unmatched semantic rule.

Six inspected examples remain held. These are triage leads, not additional
canonical attestations, and no precision or recall estimate is made from this
non-random sample.

| Reference / target | Review disposition |
|---|---|
| pv1.5#s03 / merit | Sinhala explains the dedication in terms of merit; Pāli does not explicitly name merit in this stanza. |
| pv1.1#s01 / giving | Donors and a gift-object simile are not interchangeable with every use of the noun giving. |
| pv1.6#s06 / mind | The Pāli uses an intention verb and a mind compound; a context-specific alias would require independent negative examples. |
| pv1.1#s03 / kamma | Pāli names action while Sinhala paraphrases as wholesome conduct; no blanket equivalence is added. |
| pv1.2#s03 / truth | No explicit truth teaching is established by the admonition about speech. |
| pv1.2#s01 / unwholesome | Sinhala specifies bad action in the question; the Pāli asks about action more generally. |

## Decisions and alternatives

- Translate the existing editorial scope separately; rejected translating or
  paraphrasing original BJT evidence as replacement source text.
- Complete one canonical book's remaining scopes rather than scatter small
  updates across many books. This makes the coverage boundary inspectable.
- Keep the English editorial original in Pāli mode, explicitly labelled, rather
  than generate unsupported Pāli prose or hide qualification.
- Preserve the earlier v153 cohort counts as a projection with the 24 new keys
  explicitly separated; new tests require every final key and all conditions
  to resolve exactly. Do not weaken verification or silently promote quarantines.
- Correct README's stale latest-release marker using verified v167 evidence;
  candidate metrics remain marked pending until release.

No graph/data/MCP contract or corpus queue changes in this candidate.
