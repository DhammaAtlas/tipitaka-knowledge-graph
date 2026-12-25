# Sutta Nipāta and Khuddakapāṭha editorial parity and evidence review

This presentation-only change localizes the remaining 16 Sutta Nipāta and 10 Khuddakapāṭha editorial explanations using exact English keys. These are editorial scope notes, not translations of the underlying BJT source. No graph, evidence, ontology, source, queue or verification-gate edits.

| Collection | Existing verified scope-bearing edges | Before Sinhala coverage | After |
|---|---:|---:|---:|
| Sutta Nipāta | 67 | 51 | 67 |
| Khuddakapāṭha | 11 | 1 | 11 |
| All indexed collections | 1,037 | 648 | 674 |

There are 1,034 distinct scope strings in 1,037 edges; 363 scope-bearing edges (363 distinct keys) still await Sinhala editorial review. All 862 distinct editorial condition strings already have Sinhala display. Unknown/amended scopes remain in the optional original-English lane, never speculative translations. Pāli mode retains exact original BJT source first, with labelled optional English notes. English editorial text is unchanged. No human specialist translation or source certification is claimed.

Independent AI fidelity review: 26/26 final notes compared against original English keys; one instrumental-scope clarification at snp1.12#s05 was applied and rechecked; zero remaining material fidelity errors found within this review. Mapping module SHA-256 `f15907eb40b3056310aeeb1f407a5ab3a7a652dee140297acf4a4a3ce8f708f0`; final review record SHA-256 `2054186eda73bc8b5aff22c204526eedf3ea09202f621d841e32fe4f04e49793`.

The stratified sample below is a bounded evidence-quality audit for future lexical review, not a statistical estimate of population precision/recall. No sample finding was promoted or used to loosen gates. Reproducible sample references and receipt hashes: [sample index](snp-khp-review-sample.json).

# Sutta Nipāta and Khuddakapāṭha evidence sample

SHA256 ascending v132-audit|ref|target; 2 per Snp vagga per status, 10 Khp per status; sample only, not population precision/recall; no promotion or code changes. Candidate false negatives require explicit lexicon/sense review, not assertions of verification failure.

Population: Snp 1,154 verified and 2,264 held; Khp 91 verified and 194 held. 40 sampled (20 verified and 20 held), all 40 exact pairs equal to indexed source receipt.

Outcome counts: supported: 16, supported_context: 4, ambiguous: 4, candidate_false_negative: 5, correct_hold: 11. No definitive false-positive accepted mention was found. No changes or automatic promotions recommended.

| Ref | Target | Status | Assessment | Context / reason |
|---|---|---|---|---|
| snp1.1#s17 | bhikkhu | verified | supported | Explicit monk, genuine verse subject. |
| snp1.1#s13 | bhikkhu | verified | supported | Explicit monk, genuine verse subject. |
| snp2.3#s02 | pandita | verified | supported | Wise persons judging empty speech. |
| snp2.13#s03 | bhikkhu | verified | supported | Monk addressed in instruction. |
| snp3.2#s04 | punna | verified | supported_context | Merit explicit, but interlocutor Mara advocates ritual; not endorsed as doctrine. |
| snp3.12#s20 | consciousness | verified | supported | Consciousness explicit in causal formula. |
| snp4.13#s10 | sacca | verified | supported_context | Claim of truth by rival disputants; mention not a truth certification. |
| snp4.11#s04 | lobha | verified | supported | Greed explicit, no proper-name issue. |
| snp5.6#s02 | nibbana | verified | supported | Nibbana goal explicitly stated. |
| snp5.1#s10 | citta | verified | supported | Mind/mental state explicitly described. |
| snp1.12#s10 | akusala | held | ambiguous | Pali papa in explicit negation of evil-doing; Sinhala does not explicitly render papa here. No strict bilingual promotion. |
| snp1.2#s06 | akusala | held | candidate_false_negative | Pali papa and Sinhala sin convey evil/unwholesome conduct, but exact akusala synonym needs deliberate lexical review; negated mention only. |
| snp2.3#s05 | akusala | held | candidate_false_negative | Pali compound meaning free from evil and matching Sinhala sinless formulation; legitimate lexical concept in negated/absence construction if broad node definition accepts papa. |
| snp2.7#s25 | dana | held | ambiguous | Ritual sacrifice injunction rendered as giving in Sinhala; not necessarily Buddhist dana. Hold. |
| snp3.10#s32 | akusala | held | ambiguous | Pali wrongdoer and Sinhala evil-doer; broad ethical synonym not identical named akusala headword. |
| snp3.11#s29 | tanha | held | correct_hold | Sinhala expands greed with craving, Pali uses desirousness/greed rather than explicit tanha. |
| snp4.13#s14 | dana | held | correct_hold | No giving act or named dana in sense; apparent substring/probe noise. |
| snp4.7#s04 | bhikkhu | held | correct_hold | Sinhala describes former monastic status; Pali verse does not name monk. |
| snp5.1#s28 | buddha | held | candidate_false_negative | Pali sambuddho and Sinhala fully awakened Buddha explicit; conditional prediction, not an accomplished fact. |
| snp5.5#s09 | dana | held | correct_hold | No giving; Sinhala text concerns known dhamma and suffering. |
| khp6#s10 | sacca | verified | supported_context | Truth in truth-act blessing; does not assert four truths or ordinary propositional proof. |
| khp8#s06 | sila | verified | supported | Virtue explicitly part of figurative treasure. |
| khp5#s10 | dhamma | verified | supported | Dhamma topic in timely discussion. |
| khp5#s08 | appamada | verified | supported | Heedfulness explicitly named. |
| khp6#s12 | buddha | verified | supported | Buddha explicitly named. |
| khp9#s05 | sukha | verified | supported_context | Happiness wished for beings, not claim they have attained happiness. |
| khp2#s08 | training_precepts | verified | supported | Training precept explicitly named. |
| khp9#s08 | citta | verified | supported | Mind explicit via manasam and Sinhala mind. |
| khp4#s08 | magga | verified | supported | Noble Eightfold Path explicitly named. |
| khp6#s03 | buddha | verified | supported | Buddha explicit in jewel declaration. |
| khp6#s04 | dispassion | held | candidate_false_negative | Viraga literal term and Sinhala separation from passion (within Nibbana description); precise paired variant could be vetted. |
| khp9#s05 | metta | held | correct_hold | Sinhala adds loving-kindness practice annotation; Pali verse expresses wish for happiness, not explicit metta term. |
| khp4#s03 | upekkha | held | correct_hold | Sinhala enumerates neutral feeling; Pali only three feelings. Even Sinhala neutral feeling not unambiguous brahmavihara. |
| khp6#s04 | citta | held | correct_hold | Pali concentrated, Sinhala explanatory mind; not named citta. |
| khp8#s11 | punna | held | correct_hold | Pali refers to this treasure; Sinhala expands merit-treasure, not explicit punna in row. |
| khp6#s10 | identity_view | held | candidate_false_negative | Identity-view canonical term explicitly rendered in both languages; review inflection or matcher, do not auto-promote. |
| khp7#s07 | sati | held | ambiguous | Pali recollecting prior kindness explicitly; Sinhala remembering. Not necessarily technical mindfulness as factor. |
| khp4#s05 | sanna | held | correct_hold | Sinhala lists aggregates including perception; Pali names five clinging aggregates without individual sanna. |
| khp6#s07 | panna | held | correct_hold | Sinhala inserts wisdom explaining renunciation; no explicit panna token in Pali verse. |
| khp9#s02 | sacca | held | correct_hold | Truth not named; possible probe noise. |

- 2026-12-25T09:47:29.427767+00:00: Site v132 Sinhala editorial parity ([PR #40](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/40), [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51764204726)). 26 reviewed exact-key translations (Snp 67/67, Khp 11/11), all 674/1,037 scope-bearing edges, 363 await review. Stratified 40/40 exact receipts; 20/20 sampled verified mentions supported, 11 warranted holds, four ambiguous and five candidate false negatives for future review, zero promotions. No population estimate or human certification. 26,220 verified/1,037 semantic/14,543 receipts/167 hubs unchanged. 624 checks,349/349 local/live MCP,156 aliases,295 verified routes. Worker 740,721 gzip bytes (delta +2,061), Web22,379/MCP14,951 unchanged. Rotation3→0, no corpus leaf changed; next Ummagga. [Scope and sample review](SNP_KHP_EDITORIAL_AND_EVIDENCE_REVIEW.md).
