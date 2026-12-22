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
