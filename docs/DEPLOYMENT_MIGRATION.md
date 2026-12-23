# DhammaAtlas deployment origin

The 22 December 2026 migration preserves personal repositories and all historical release records. The durable code and queue are in `DhammaAtlas/tipitaka-knowledge-graph`. The public asset-only repository is `DhammaAtlas/tipitaka-release-assets`; do not publish code or raw bilingual text to it.

## Tiṃsatinipāta baseline

- Code baseline: `0e2cba618d02c5207abea5aa9c80a06a4818468d`.
- Retained immutable code-repository asset commit: `b314d23b5d09a3f5cb7ecdff0518d1cebd545f0a`.
- New independently verified public asset commit: `4ad06b9c9520f22aed76902440ce810e5ad84f41`.
- Both asset trees: `18f06cb8aa64f64e657c97affbcfa993497a5a8c`, 223 JSON routes plus the manifest.
- The existing ChatGPT Site and public MCP URL remain the same. Deployment and checks are recorded in the queue after live verification.

## Publish workflow

Build and verify the candidate from the organisation code repository. Stage an immutable quote-free tree on its retained asset branch. Publish only that identical tree in the public asset-only repository, with a non-force compare-and-swap. Verify all 223+ manifest routes and their SHA-256 hashes anonymously, not merely the commit ID. Pin the separate public commit using:

```sh
TIPITAKA_GRAPH_ASSET_BASE=https://raw.githubusercontent.com/DhammaAtlas/tipitaka-release-assets/<full-commit>/ \
TIPITAKA_GRAPH_ASSET_DIR="$PWD/out/graph-assets" \
node mcp/build-worker.mjs web/dist out/worker.mjs graph/verified_graph.json
```

Recheck Worker and core budgets and exact artifact hashes. Deploy only after exact feature/PR/main CI. Verify live assets and the pinned-source MCP grounding suite, then atomically finalize the queue and mirror the exact asset tree on code main. Never write back to personal repositories, weaken licensing constraints, or change the public Site audience.

## Worker font partition

The release manifest also allowlists the **already deployed** Noto Sans Sinhala (400, Sinhala subset) and Cormorant Garamond (600, Latin subset) WOFF and WOFF2 files, built from the exact lockfile Fontsource dependencies. The two original SIL Open Font Licence notices under `/licenses/` accompany those four binaries. Static font/license URLs and browser WOFF fallbacks stay identical. The Worker serves their exact pinned bytes with the original MIME types after validating length and SHA-256; it never accepts arbitrary external assets, redirects, or public application JavaScript/CSS. These are the only non-JSON entries. Publish the manifest by copying raw bytes without UTF-8 conversion or JSON parsing for those six assets; preserve their exact paths and hashes. Run `node scripts/check-worker-assets.mjs out/worker.mjs out/graph-assets web/dist` before promotion. Previous immutable release commits remain unchanged and retain their original inline-font Worker rollback.

## Asītinipāta closing · Site v112 (23 Dec 2026)

- Exact code main `1d4d331b182a37e9a3cf05e2f1277daf93f09bde` tree `fa31cb617e722f9e34302e4932940eed4ee52235`; prepared code+mirror tree `43523bda2cbd5894d1e4609f5139354734dd08f5` before documentation finalization.
- Public asset-only immutable commit `d193ab90ad55c877d0f2b62d0548e4b222d27539`; retained code-repository asset commit `b0eeb80319f221e569d05c470535a5bbda3c2382`; both reconstruct identical Git tree `55a1a4da2317ab014f776ba7edaad1f1340c6a96` (265 files including manifest,17,851,223 bytes). All265 anonymous raw public routes byte/hash exact.
- Manifest SHA `1679529d26e4dfe9d311aa2810570fa727c42dfc18f33165aa2ef283c2effb19`; Worker `f2499a44997f2e0ffb582dac2f2038e7dc6d9a0b9b24940eef501b0b9b5a7cd7` pinned to this public asset commit; Worker881,628 gzip bytes. No raw BJT data, no verbatim quotation keys in public assets.
- Site version `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_9b86c8e40da88191abc656604374b8ba`, deployment `appgdep_6b2be430b0f8819194cff0da023d2284` at 2026-12-23T15:09:51.021803Z. Verified264 external +4 compiled assets exact, both HTML normalized exact and289/289 public live MCP queries (787 receipt occurrences). URLs and public audience unchanged; personal repositories and Jātaka Cosmos untouched.
