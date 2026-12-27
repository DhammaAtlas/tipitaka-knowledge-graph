# Sinhala editorial scope coverage: Therīgāthā completion and Petavatthu first batch

This verified UX-only release is based on the verified v152 graph: 214 canonical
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

## Verified release

2026-12-27T20:35:20.574170+00:00: Site v153 [PR #62](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/62), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/52163669048). Thirty Sinhala editorial scopes: Therīgāthā 101/101 complete, Petavatthu 15/39, all books 977/1,200 (223 pending). Graph, report, 29,655 verified links, 1,200 semantic claims, 16,159 receipts, 214 canonical concepts, 199 hubs, 98 packs/13 books and 20,992 held unchanged. Read-only triage 2,261 hints, zero promotions; no measured precision/recall claim. 716 local tests, 427/427 live grounding checks and 821 receipts, 214/214 alias queries, 325 live routes (323 exact plus two strictly normalized host HTML appendices), 642 immutable asset routes. Worker 780,917 B gzip (+2,013), Web 25,516/MCP 18,024 B. Actual public SI/EN/PI thig106.13#s64 and pv1.1#s02 receipts and scope fingerprints exact; no horizontal overflow; SVG fallback only. Native feature/PR/main CI passed. Guarded Firebase same-SHA retry passed after upstream 503, seven sampled routes identical. Rotation 3→0; next kn-mn-9. No canonical source, edge or receipt altered.
