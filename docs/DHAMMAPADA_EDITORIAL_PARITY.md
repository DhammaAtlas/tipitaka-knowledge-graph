# Dhammapada: Sinhala editorial scope parity

This is a presentation-only localization change. A scope note is an editorial explanation of what a verified relationship does (and does not) assert. It is not a BJT translation and is never substituted for a Pāli/Sinhala citation receipt.

- Prior verified baseline: 81 Dhammapada semantic edges had 81 distinct English scope notes. 9 already had Sinhala display text; 72 fell back to optional English. All 72 are mapped by their exact English key in `web/src/dhp-editorial-si.mjs`.
- Test scope: all 81 existing Dhammapada notes must have a nonempty Sinhala display; English remains original, and Pāli remains source-first with explicitly labelled optional original English editorial prose. Unknown notes do not receive speculative fallback translations. Actual graph and mirrored scope keys must agree.
- No changes to canonical text, verified graph, receipts, lexical matching, thresholds, corpus queue, or quarantined candidates. No new doctrinal or historical claim.
- Independent AI translation and fidelity review are distinct from human specialist certification. The review is limited to the existing English editorial meaning and does not certify the translation of scripture.
- Corpus-wide baseline: 516 of 978 distinct scope notes were missing Sinhala across 456 references. All 806 distinct editorial conditions already had Sinhala. Completing this batch leaves 444 scope notes awaiting review. Candidate counts are not a human-annotated precision/recall estimate.

The release entry in [Run history](RUN_HISTORY.md) will record exact CI, live version, and budgets after verification.

Independent AI fidelity review: all 72 final notes compared with exact source keys; 3 wording clarifications (Dhp52, Dhp83, Dhp285) rechecked; zero material fidelity errors found. Review mapping SHA-256 `7b9b5f2efe2cb7770a9e36f0d440aa06ad07ae97701b12983de56869ef17bb3f`; review record SHA-256 `458f16c2c190254772f98d3cb0146f8e16278260acbcb24c3bbe7d5b20d876cc`. No human certification is claimed.
