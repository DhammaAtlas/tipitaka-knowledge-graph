# Mahāniddesa chapter 9: Māgaṇḍiyasuttaniddesa

Candidate from v153 on the verified pinned BJT publisher file `kn-mn-6.json`, SHA-256 `2514ab35601c72e33a1ac4e57e10c3f28b4ba6ecbda486063f23a5d52e0d9c6a`. Opening 43:5, colophon 61:3, next chapter 61:5 excluded. Pack `mnd-9` belongs to canonical book `mnd`; local receipt prefix `mnd9.` is not a CST sutta ID.

## Exact coverage
13 sections, 77 exact aligned receipts (13 root verses, 3 fully paired quoted verses, 61 prose exposition rows). 14 abbreviated recitations excluded; 12 attribution markers excluded, including 56:5 where the Pāli lane is empty. 56:3 is a quoted reprise followed by a separate explanation; the abbreviation is held, the complete adjacent explanation is indexed. No guessed split, no reconstructed translation. Native browser source lookup independently checks both lanes and chapter boundaries. A one-way SHA-256 witness of all native rows and boundary markers replaces literal publisher snippets in both parsers; official collection titles remain metadata.

All 214 canonical headwords scanned. 240 verified links (138 lexical, 12 semantic, 90 structural); 177 quarantined (166 bilingual mismatches, 6 reviewed overlaps, 5 ambiguous). No source, edge, receipt or entity from v153 is changed: historical projection SHA-256 is rechecked. Claims separately distinguish wrong views and their suffering/delusion, the marks of conditioned formations, all phenomena as not-self, path knowledge, unwholesome states and their outcomes, suppression versus final abandonment, and overcoming the three conceits. The exact English scope and reviewed Sinhala editorial paraphrase are kept separate from BJT Pāli/Sinhala; conditions are provided for all 12 claims, not a diagnosis of individuals.

## Choices and alternatives
- Retain complete quoted verses as quoted verses, not additional root verses or dropped evidence; exclude all abbreviated bilingual reprises instead of inventing a full Sinhala translation. Reject the Sinhala-only marker as a receipt, retain valid adjacent explanation.
- Hold Taṇhā where it denotes Māra's daughter, not doctrinal craving; retain the explicitly separate lust expression in the explanatory row. Hold exclusive-truth debate language and generic competing paths/doctrines instead of broadening lexical rules.
- Reuse the vetted canonical ontology, rather than create debate-specific phrase nodes. Preserve the conditional and speaker context and distinguish temporary suppression from arahant-level abandonment.
- Follow the existing three-language receipt model, including clearly labeled English editorial original in Pāli mode, rather than silently machine-translate. Use exact scoped Sinhala keys; no new global localization claims.
- Extend historical projection tests rather than replacing their expected byte hashes; add independent native first/last and alias-boundary tests plus a directed path grounding case. Retain existing budgets and sharded book grouping.

## Candidate totals
29,895 verified edges, 1,212 semantic claims, 16,236 receipts, 18,194 nodes, 214 canonical concepts, 199 cross-text hubs, 99 physical packs across 13 canonical books. 21,169 held. Integrity passed. This is candidate data only until all CI, live MCP and both public hosts are verified.

### Hosted test fixture correction

The candidate's first hosted gate reached the native receipt-readiness test
after the 3D, language, bounds and performance checks passed. The test's
independent expected identity-view ledger still listed eight receipts; the
new verified ninth record is `mnd9.12#s02` at `kn-mn-6/59-2`. Preserve all
eight previous exact expectations and add only this reviewed pair, including
its physical pack in the lower-ranked collapsed disclosure. No render metric,
timeout, source gate, or eager-load assertion is relaxed. An explicit
`node scripts/receipt-readiness-browser-smoke.mjs --fixture-only` preflight
now validates the exact ledger and disclosure ranking before browser setup;
the normal invocation retains the full native DOM checks. The alternative
of deriving expected counts from the actual graph itself was rejected as
circular.
