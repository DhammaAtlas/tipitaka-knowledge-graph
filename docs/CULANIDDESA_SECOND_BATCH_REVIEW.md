# Second Pārāyana exposition batch (v181 candidate)

Four contiguous source windows in pinned BJT file kn-nc-5.json (SHA-256 9cae167ad18924c2b3805269dc0e97f30c01f43c4a4800cb8d52e6a79e13bd01), without treating local graph refs as independent suttas. Each chapter and following heading verified together. No source bodies included in public assets or this review. The prior graph, held set and processed index project byte-identically to v180; no ontology node promotion.

| Chapter / pack | Receipt refs | Native page indices | Receipts | Verified links | Held |
|---|---|---|---:|---:|---:|
| Kappa nc-10 | nc11. | 47–53 | 27 | 105 | 56 |
| Jatukaṇṇī nc-11 | nc12. | 54–60 | 30 | 115 | 78 |
| Bhadrāvudha nc-12 | nc13. | 61–66 | 23 | 114 | 65 |
| Udaya nc-13 | nc14. | 67–76 | 50 | 148 | 99 |

281 canonical targets per pack. 130 paired receipts: 20 root verse, 7 cited verse, 2 cited prose (one containing an embedded quote and subsequent explanation), 101 exposition. 49 independently scoped semantic links, with rule identity fingerprint 52ecbe3578b10c7c5e5f17858555c69a161e341a78b6c99a9382af5f4e8eab95. Eight reviewed lexical sense holds retained. Three alternative preparatory/temporal precedence readings at nc14.3#s03 are held as semantic conditions do not follow merely from preceding liberation. No blanket consciousness-cessation inference. Jatukaṇṇī explicitly enumerates all four taints; three existing category IDs linked while views-taint remains unindexed, not absent from the source.

Exact candidate counts: 36,360 verified links including 1,549 semantic, 17,973 receipts, 20,246 connected nodes, 267 cross-text bridges. Integrity audit passed. Queue stays pending until release.

## Choices and trade-offs

- Pinned native windows and actual boundary witness hashes over guessed section splits. No new multirow ranges; earlier Nanda 2:1 range preserved unchanged.
- Root verse, cited verse/prose, and exposition kept distinct. Retain exact paired source receipt instead of splitting embedded quoted prose into fictional independent passages.
- Existing canonical endpoints plus precise editorial conditions, not invented concepts to meet targets. Four taints editorial context, three indexed IDs.
- Hold temporal-precedence claims rather than choose broad causal predicates, even when it reduces semantic yield.
- Sinhala localized editorial scopes; Pāli mode retains the pre-existing separate disclosure of original editorial text rather than fabricate Pāli translations; all canonical labels and source layers retain EN/SI/PI parity.
- Compose exact historical projection with independently checked v180 graph/index/held fingerprints, not changing any earlier expected hashes or dropping exhaustive assertions. Full-current totals increase by precisely new collection/receipt/claim counts.
- Local per-file Python tests avoid memory spikes after executor reset; same tests all executed. Hosted CI must run original native browser and complete pipeline checks before promotion.

Local verification: 371 Python tests (85 test files), 454 web tests, 29 MCP tests, 561/561 golden cases and 985 receipt occurrences, sharding/growth and worker/graph asset budgets, deterministic documentation sync. Browser-frame unit test passed; local native Chromium executable unavailable in the restored cloud, so browser gate still requires hosted CI. Worker 829602 B gzip, web core 32902 B gzip, MCP core 21959 B gzip. No deploy or main promotion by this candidate preparation.
