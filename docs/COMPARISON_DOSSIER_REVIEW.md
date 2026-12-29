# Comparison dossier: progressive chapter disclosure and exact coverage

Candidate for v164, starting from main `fde830fbbb1fe952f04c6b931ab4a5fe97fa69a7` (v163). This is a UI-only rotation; no receipt, source, claim, lexicon, quarantine, MCP contract or corpus-queue mutation. Completion and deployed versions are recorded only after release gates.

## Scope and reproduction

The cross-book comparison previously displayed indexed receipt counts next to a semantic count of **only the loaded** edges, without distinguishing their coverage. It also exposed every pending chapter load action at once. The new comparison keeps the full indexed count, counts distinct available linked receipt refs separately, and labels loaded semantics explicitly in EN/SI/PI. The first four pending chapter controls remain visible; a native disclosure lists every other pending chapter on demand, in manifest order. Opening tabs/disclosure performs no download; only the individual existing load action does. Explicit complete semantic-summary hydration is unchanged. Source links, editorial qualifiers and verified predicate directions remain exactly as before.

Dossier sorting reuses one numeric collator, and the cross-book builder indexes sections by ID while retaining original manifest order. The no-network benchmark compared both old exact modules with new ones against 243 canonical headwords and 104 packs across cold, four-overview and fully hydrated states. It checks the entire previous result after removing only the newly introduced independently verified available-count field. Concept dossiers have exact full-result equality. Six alternating timed samples, 1,458 model calls each, gave baseline median 5153.08 ms and candidate 4173.07 ms (1.23×); 1458 result parity comparisons passed. Timing is a local model microbenchmark, not page latency or GPU FPS. Concurrent rebuild activity introduces noise; do not claim a universal speedup. To reproduce:

```sh
git show fde830f:web/src/cross-text-model.mjs > web/src/.cross-text-baseline.mjs
git show fde830f:web/src/concept-explorer-model.mjs > web/src/.concept-explorer-baseline.mjs
node scripts/benchmark-comparison-dossier.mjs --baseline-comparison web/src/.cross-text-baseline.mjs --baseline-concept web/src/.concept-explorer-baseline.mjs
rm web/src/.cross-text-baseline.mjs web/src/.concept-explorer-baseline.mjs
```

The existing native browser verification remains mandatory. The controlled SVG drawer regression now checks the actual Mahāniddesa comparison tab at 1440 and 390 pixels in all three languages: correct indexed/available counts, exactly four visible chapter actions, expanding the remaining two without network fetches, no overflow. The original native WebGL and complete-summary acceptance checks are retained.

## Bilingual quality audit (read-only)

The exact v163 held inventory has 22,595 candidates. The top ten targets are sacca 1,823, citta 1,558, dhamma 1,038, buddha 952, bhikkhu 905, panna 899, dana 773, magga 748, punna 604, sukha 555; together 9,855 held candidate rows. The reason distribution is bilingual_mention_not_matched: 22,219, bilingual_semantic_rule_not_matched: 1, reviewed_lexical_sense_overlap: 280, reviewed_name_or_title_overlap: 48, reviewed_lexical_sense_ambiguous: 47. Existing deterministic `audit_quarantine_noise.py` found 2,327 sole-prefix advisory hints and 71 mixed-prefix hints across six target rules, using absence of the Pāli match and exact Sinhala token masking. This does **not** establish false-positive labels, precision or recall: a stratified human-reviewed bilingual ground-truth sample is required. No promotion, broad stem deletion or negative-context rule is warranted by these counts alone. All candidates stay held. Audit outputs are quote-free and local only; their exact input hash is the v163 release. Run `python scripts/audit_quarantine_noise.py > out/quarantine-triage.json` to reproduce.

## Design decisions beyond the request

| Chosen | Alternatives | Trade-off |
|---|---|---|
| Four visible actions plus a native disclosure | Show all chapters; a dropdown; automatically fetch more | Keeps the reading surface compact, preserves manifest order and keyboard navigation, and never hides a pending chapter permanently. One extra action for distant chapters. |
| Three explicit indexed/available/loaded-claim counts | One combined count; estimate unloaded claims | Slightly more copy, but no implication that unloaded evidence is absent or already available. |
| Reuse numeric collators and indexed section lookup | Memoize whole dossiers; replace exact sort with lexical sort | Improves repeat work without stale cross-shard caches or changing native receipt order. |
| Advisory quarantine counts only | Automatically remove suspect stems; promote Sinhala-only matches | Avoids false precision and recall claims; preserves every existing verified and held receipt without altering source verification. |
