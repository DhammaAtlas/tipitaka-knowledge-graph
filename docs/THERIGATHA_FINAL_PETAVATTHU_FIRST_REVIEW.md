# Sinhala editorial scope coverage: Therīgāthā completion and Petavatthu first batch

This UX-only candidate is based on the verified v152 graph: 214 canonical
concepts, 29,655 verified edges, 1,200 semantic claims, 16,159 receipts and
20,992 quarantined candidates. Only the browser's reviewed editorial
explanation dictionary changes; no canonical text, source receipt, edge,
predicate, label, evidence fingerprint, matching rule or graph export changes.

## Coverage

| Collection | Scope explanations | Sinhala before | Sinhala after | Still pending |
|---|---:|---:|---:|---:|
| Therīgāthā | 101 | 86 | 101 | 0 |
| Petavatthu | 39 | 0 | 15 | 24 |
| All indexed books | 1,200 | 947 | 977 | 223 |

The final 15 Therīgāthā entries are the Isidāsī and Sumedhā passages. The
first 15 Petavatthu entries cover giving, merit, bereavement, narrative
destinations and harmful conduct. Existing conditions accompany these
translations without being removed or rewritten. These are editorial
explanations, not new BJT translations, human-certified historical facts,
or claims that suffering diagnoses wrongdoing.

## Design choices and alternatives

- Finish Therīgāthā coverage, then start Petavatthu rather than scatter
  isolated annotations across the remaining backlog. This delivers a
  complete book and a coherent next group while retaining review boundaries.
- Localize exact scope keys, not free-form runtime translation or a broad
  glossary replacement. The English original remains visible in English
  mode; original English is explicitly available in Pāli mode and for the
  remaining untranslated Sinhala scopes.
- Keep sensitive narrative qualifiers visible: the speaker's accounts of
  prior deeds, loss and destinations are not universal causal diagnoses or
  grounds to blame someone for suffering. Do not convert testimony into
  an unqualified doctrinal assertion.
- Preserve exact historical test cohorts while adding a separate assertion
  for all 101 Therīgāthā scopes. Changing a count without its historical
  projection would obscure the original verified coverage.
- Leave the matcher and quarantine untouched; read-only triage is not
  annotated precision/recall and does not authorize promotion.

## Verification
Candidate checks replay all 30 exact fingerprinted edge keys, bilingual
receipts, unchanged conditions and three-language behavior, including
negative modified-scope tests. Prior graph/report bytes and all graph-data asset bytes must remain unchanged; a generated vendor bundle name may change and must be republished in an exact immutable tree; native, hosted and live gates remain mandatory.

### Read-only quarantine triage

The exact v152 quarantine has 20,992 held candidates (20,744 bilingual
mention mismatches, 1 bilingual semantic mismatch, 160 sense overlaps,
48 name/title overlaps and 39 ambiguous sense reviews). Top mention drivers:
sacca 1,678; citta 1,494; dhamma 938; buddha 902; panna 825; bhikkhu 816;
dana 737; magga 699; punna 601; sukha 528.

The existing deterministic prefix triage flags 2,261 already-held lexical
candidates: 2,191 possible prefix-only overlaps and 70 mixed possible
overlaps. Sacca accounts for 1,316 prefix-only hints and 35 mixed hints.
These are review hints, not verified false positives or measured precision
and recall. All candidates remain held; no matcher edit, promotion or
deletion is proposed without context review. Prioritize sacca in a
separate sense-adjudication pass.

### Asset build decision

The graph is byte-identical, but Vite emitted a new hashed Three.js vendor route. 319 immutable files remain exact, and only the vendor route plus manifest change. Reuse of the old immutable origin would fail its manifest gate, so prepare a new tree, preserve every prior asset commit and pin only the new verified public origin. No budget raising or external dependency changes.
