# Continuous improvement

Read `main`, the current release mirror and the verifier output before comparing any counts. The ingestion queue records complete leaf releases; historical architecture snapshots are not the live baseline.

When there is room after the exact receipt gates, make one small, tested improvement. Rotate among bilingual recall/precision with negative examples, explicit semantic scope and direction, meaningful cross-text readings, accessible exploration, and measured startup or rendering costs. Preserve existing identifiers, provenance, and no-redistribution constraints. Add the measured change and deferred risks to the run history.

### Pāyāsivagga core transport

With Pāyāsivagga included, the unmodified core format exceeded the existing web gzip limit at 66,047 bytes. The lossless v3 wire format uses signed edge-index differences, an implicit verified status, and trimmed trailing optional nulls. Browser and MCP restore full records and can still read both older formats. Re-encoding the same candidate produces 64,152 web gzip bytes; the MCP core is 93,037 bytes. Shard schemas, coverage, source checks, order and budgets are unchanged.

- Petavatthu’s opening increased the baseline viewer payload beyond the existing gzip cap. Sinhala and Sinhala-script Pāli labels now use a lossless printable wire alphabet in viewer core only. Runtime labels, search strings, individual shards and MCP data retain their original Unicode; older core encodings still decode.

- Ubbarīvagga keeps 297 numbered entries in 282 bilingual passages, including twelve shared Sinhala translations. The public MCP core now uses the same lossless Sinhala-label wire alphabet as the viewer, with no change to runtime names, aliases, relations or receipts.

- Cūḷavagga retains four exact many-to-one alignments; 130 receipts, 59 bilingual mentions and nine passage-scoped semantic claims were added. Viewer catalog v2 uses dense lossless count encoding to stay within the fixed startup cap and still reads previously published v1 catalogs.

- Mahāvagga closes Petavatthu’s numbered BJT coverage with 298 exact bilingual pairs, 173 verified mentions and 11 scoped semantic claims. Lossless column-packed core edges and per-book MCP example dictionaries retain older decoders and all runtime fields. On the prior corpus, compression changed Web from 65,061 to 63,913 gzip bytes and MCP from 98,027 to 91,761. With this chapter included, Web is 65,096 and MCP 93,966 gzip bytes, within the existing 65,536 and 98,304 limits.

- Buddhavaṃsa opening: Reversible dictionaries compress repeated editorial conditions and selected manifest strings. On the prior corpus, gzip sizes drop from 65,096 to 63,630 bytes (Web) and 93,966 to 92,992 bytes (MCP) without changing runtime values. The new candidate is 64,485 Web / 94,772 MCP gzip bytes. No budget was raised.

- Buddhavaṃsa chapters 4–6: front coding of adjacent wire labels and a reversible marker for editorial conditions that repeat their scope keep the new web core at 64,114 rather than 65,671 gzip bytes. The MCP core is 95,083 gzip bytes. Browsers and MCP restore every original field and still read older wire payloads. The fixed startup budgets are unchanged; future books may require structural index partitioning rather than further text compression.

### 2026-12-22 · Compact MCP comparison receipt dictionaries

Version 3 stores common prefixes of adjacent receipt IDs in the already ordered comparison dictionaries. It does not reorder or remove any examples, source anchors, range metadata, or predicates. Older v1 and v2 cores remain readable, while malformed v3 prefix locators fail closed. With Buddhavaṃsa 22–24 included, the MCP core fell from 97,837 to 94,288 gzip bytes against the unchanged 98,304-byte limit. The browser core is 65,248 of 65,536 gzip bytes; browser headroom remains narrow. These are bundle sizes, not measured network or render latency.

### 2026-12-22 · Compact browser receipt indexes

The browser locator wire format preserves receipt order, range metadata and external publisher paths. It stores shared prefixes of adjacent receipt IDs and signed deltas for local coordinates, while retaining older decoders. This reduced the closing-shard prototype from 65,931 to 64,799 gzip bytes after also quarantining two scope mismatches. The prior published browser core was 65,248 bytes. The limit stays at 65,536; MCP and Worker remain below their existing limits. These are bundle sizes, not measured load latency.

- Cariyāpiṭaka: fixed the verifier’s structural-edge assumption that each discourse begins at segment 01. Membership now binds to the ingestion manifest’s exact first receipt, including books that preserve continuous source verse numbering. Browser node columns compress the existing labels; they do not change graph contents.

- Jātaka Ekakanipāta candidate: 150 native 1:1 pairs and ten reviewed semantic claims. The growing title catalogue otherwise exceeded both startup limits (Web 68,177; MCP 102,669 gzip bytes). Opt-in title sharding moves 270 real Sutta nodes (Theragāthā and Jātaka Ekakanipāta) from the core to their original collection shards, with versioned title-only search indexes. MCP reuses the browser's lossless column transport. Web 64,370 and MCP 95,779 gzip bytes, no raised budgets; full-source receipt and graph identity unchanged.
- Dukanipāta candidate: 207 native stanzas yield 206 exact bilingual receipts (one explicit shared translation), 99 mentions and 11 distinct reviewed claims. Prior per-pack verification reports are byte-equivalent as JSON values. Deferred story titles keep startup gzip at Web 65,309/65,536 and MCP 97,523/98,304 bytes, leaving only 227 and 781 bytes. Next addition must compact or defer more title metadata before publishing; do not increase the budget. Canonical Jātaka remains one galaxy.

- Tikanipāta candidate: preserve all 150 exact aligned stanzas and 50 native trailing headings; six unnumbered recitations remain out of the verse index. Ten scoped claims, 40 verified mentions and 142 quarantined candidates (64 canonical targets). The inverse description of craving cessation was rejected by the existing integrity audit. Existing Udāna and Itivuttaka title catalogs are now deferred losslessly, preserving exact names and canonical identities. Browser core decreases from 65,309 to 63,104 gzip bytes; MCP core from 97,523 to 94,850 bytes. Budgets unchanged; these are transfer sizes, not measured latency.

- Catukkanipāta candidate: 64 canonical lexical targets, 200 exact native paired receipts, 73 verified mentions, 11 scoped claims and 179 quarantined candidates. Previous 61 pack records are identical as JSON values. Web core 63,852/65,536 gzip bytes, MCP core 96,216/98,304; Worker 964,658/1,150,000 gzip bytes with no raised limits. These are transfer sizes, not latency measurements.

- Pañcakanipāta candidate: 64 canonical targets, 140 exact receipts and 11 reviewed relations; all 62 previous per-pack report records unchanged. Native verse counts vary from five to ten, with a five-story closing vagga, and the next nipāta begins at page 14 of the separately pinned file. Web core 64,636/65,536 and MCP core 97,396/98,304 gzip bytes; Worker 966,228/1,150,000. Both startup budgets now have less than 1 KiB headroom. Defer further exact title catalogs before scaling rather than raising limits.

- Chakkanipāta candidate: 64 canonical targets; 140 exact native pairs and 13 scoped semantic relations. Explicitly checked the shared source's next-nipāta boundary and all variable story lengths. Deferred title catalogs for Sn 3–5, Therīgāthā 8–11, Vimānavatthu opening and Petavatthu Ubbarīvagga without deleting nodes or altering prior pack metrics. Browser core 63,816/65,536 and MCP core 96,685/98,304 gzip bytes; Worker 968,034/1,150,000. No raised budgets. Transfer sizes, not measured latency.

- Sattanipāta candidate: 64 canonical targets and 159 paired receipts. The second vagga has 11 numbered stories; the parser cannot assume groups of exactly ten. Fifteen reviewed semantic claims, 14 supporting verses. Exact title catalog deferral for Thag 2–3 and Vv 2–3 retains old evidence while keeping core gzip sizes at Web 63,717/65,536 and MCP 96,775/98,304; Worker 969,868/1,150,000. No budget changes; transfer sizes, not latency.

- 2026-12-22 Sattanipāta post-release CI correction: final mirror CI 51037220833 exposed two issues concealed by candidate tests loading the previous mirror: an obsolete eager-heading floor (>500) and 39 unrendered real structural headings (11 Itivuttaka vaggas, the Khuddakapāṭha book root, 27 Jātaka vaggas). Route native hierarchy IDs to the correct physical pack, keep citation anchors and graph receipts unchanged. The replacement regression asserts exact membership and position of every core heading, one initial core read, a populated constellation for every canonical book, and exact lazy title-catalog inventory against each collection shard. Test both checked-in mirror and freshly generated candidates; guided-journey test uses the current candidate when present. No corpus, graph edge, asset digest or budget changes.
