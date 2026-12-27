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

The release manifest also allowlists the **already deployed** Noto Sans Sinhala (400, Sinhala subset) and Cormorant Garamond (600, Latin subset) WOFF and WOFF2 files, built from the exact lockfile Fontsource dependencies. The two original SIL Open Font Licence notices under `/licenses/` accompany those four binaries. Static font/license URLs and browser WOFF fallbacks stay identical. The Worker serves their exact pinned bytes with the original MIME types after validating length and SHA-256; it never accepts arbitrary external assets or redirects. In addition, exactly one content-hashed `/assets/three.module-XXXXXXXX.js` vendor chunk is externalized: a Vite build-time ownership gate accepts only Three.js dependency modules, and `/licenses/three-MIT.txt` contains the exact locked package license. The same immutable manifest SHA-256/length validation and explicit JavaScript MIME apply before execution; main application JS, other vendor JS and CSS stay packed. The eight non-JSON entries are copied byte-for-byte; preserve exact paths and hashes. CI enforces the unchanged absolute Worker limits and the stricter operational target of less than 920,000 gzip bytes. Run `node scripts/check-worker-assets.mjs out/worker.mjs out/graph-assets web/dist` before promotion. Previous immutable release commits remain unchanged and retain their original inline-font Worker rollback.

## Asītinipāta closing · Site v112 (23 Dec 2026)

- Exact code main `1d4d331b182a37e9a3cf05e2f1277daf93f09bde` tree `fa31cb617e722f9e34302e4932940eed4ee52235`; prepared code+mirror tree `43523bda2cbd5894d1e4609f5139354734dd08f5` before documentation finalization.
- Public asset-only immutable commit `d193ab90ad55c877d0f2b62d0548e4b222d27539`; retained code-repository asset commit `b0eeb80319f221e569d05c470535a5bbda3c2382`; both reconstruct identical Git tree `55a1a4da2317ab014f776ba7edaad1f1340c6a96` (265 files including manifest,17,851,223 bytes). All265 anonymous raw public routes byte/hash exact.
- Manifest SHA `1679529d26e4dfe9d311aa2810570fa727c42dfc18f33165aa2ef283c2effb19`; Worker `f2499a44997f2e0ffb582dac2f2038e7dc6d9a0b9b24940eef501b0b9b5a7cd7` pinned to this public asset commit; Worker881,628 gzip bytes. No raw BJT data, no verbatim quotation keys in public assets.
- Site version `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_9b86c8e40da88191abc656604374b8ba`, deployment `appgdep_6b2be430b0f8819194cff0da023d2284` at 2026-12-23T15:09:51.021803Z. Verified264 external +4 compiled assets exact, both HTML normalized exact and289/289 public live MCP queries (787 receipt occurrences). URLs and public audience unchanged; personal repositories and Jātaka Cosmos untouched.

## Fourth canonical ontology release · Site v113 (23 Dec 2026)

- Exact main `91e432cece0696679ce6d5bc06cace86b70a6d5e`, tree `f2bd6c4b412174d0b515c9b663d8ecbd2418d2a5`; code+mirror tree `956658f68bdc240d0ea3eb4cc2ad20072b04d605` before docs.
- Immutable public asset-only commit `2429e49029d522eb3aefdc534acac136c41ca721` and retained asset branch commit `e8e1c3f4990983f518b1b7494d49c876596863a1` both reconstruct tree `a5169f71b4c3ffc36c7813c47ab2ee437694a1a4` (265 files including manifest;17,887,029 bytes). All265 anonymous raw public paths match. Manifest SHA `86c25fee643df7db8cf9783eef09ce2bbb028b2d08313500a0339e031415fc2e`; Worker `0438d1dbb39544cec1b4ad7cab46a2528bb1976fd9f32ff03aa2641a8297b0b3` pinned to the public asset commit.
- Site `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_b3827758aa5c81919e54fc2f226bd1c3`, deployment `appgdep_6b2bec2a21588191923d86110768f9a9` at 2026-12-23T15:43:51.389298Z. Verified264 external plus4 compiled exact assets, both HTML normalized exact and292/292 live grounding/788 receipts. No corpus queue/source changes; public URL/audience unchanged.

## UI receipt-readiness release · Site v114 (23 Dec 2026)

- Exact main `e1b521d8adf775ccd9e7fc66678330f74ab1345a`, tree `a636ebb04158b11fc75c9f979ba525707652a817`; same immutable public commit `2429e49029d522eb3aefdc534acac136c41ca721` and retained asset branch `e8e1c3f4990983f518b1b7494d49c876596863a1` (tree `a5169f71b4c3ffc36c7813c47ab2ee437694a1a4`,265 exact files). No asset branch or corpus mutation. Manifest `86c25fee643df7db8cf9783eef09ce2bbb028b2d08313500a0339e031415fc2e`; Worker `d7d8763402b41120f8d25a79db9c07f8789a3435a85cdf53988a1b3ce7f666ff`.
- Site `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_34db9fd385ac8191959f5214898d1c7f`, deployment `appgdep_6b2bf83f93e08191821e10d1fc58d578` at 2026-12-23T16:35:25.750653Z.264 external plus4 compiled exact, both HTML normalized exact and292/292 live grounding/788 receipts. Public URL/audience unchanged.

## Mahānipāta Mūgapakkha release · Site v115 (23 Dec 2026)

- Exact main `6820b5c537496da43cea40cc543ada770d96f5a6`, tree `e188ff722e8f2ff4e268cf7a8ec566d4cd54dcfc`; code+mirror tree `1e9c8c1a13ff1649ac5abece57c34bbdd5d72f24` before final docs.
- Immutable public commit `09ef2e1440ba1739b2a8b6db91a860923a6af79c` and retained branch commit `b41dbc54cfc062740ed6a8308b44c5b146e75938` both tree `3e36f6de8f50f021af5576aa775da96b93f36ac5` (268 files,18,031,473B). All268 anonymous raw paths match exact SHA and bytes. Manifest `216ffdbd957880e4f334d1d6624a24f1680cd6f46bb42f9191c6300344bc6117`; pinned Worker `7e85d110d367391fca5c01453c66a09a0cfe91b0668dd0c7aa7bc9a2f11ac704`.
- Site `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_b4d41c674e2c8191b3aec2715b8875f6`, deployment `appgdep_6b2c05a848ac8191beb5eaf81b9c5d1d` at 2026-12-23T17:32:39.491556Z.267 external plus4 compiled exact, both HTML normalized exact and295/295 live grounding/792 receipts. Public URL/audience unchanged.

## Mahānipāta Mahājanaka release · Site v116 (23 Dec 2026)

- Exact main `989040e1069f0b7e74b2f66cf99dce13167b4628`, tree `4588f974a794e0e4db45b63aba700af21824e66e`; code+mirror tree `59a7e576b812b1ae843ed6230ed0db7144700347` before final docs.
- Immutable public commit `07112f591d6aa8150abbd169e1da8f3fc8735aea` and retained branch commit `283251408f1d2e2226ebe3feedf41a297abdb6de` both tree `a1d86ca990744c02f24f9b683902ec0f69c5fc04` (271 files,18,225,787B). All271 anonymous raw paths matched exact SHA/bytes. Manifest `fa3981898c3432e235fd3b443bd88b655f94fad25309ce1624c6be7d023a0a37`; pinned Worker `8f9aeaddb3b0ebdd31e935c87a763d038fc19b3bbcdf00d7abdbd823c442f24c`.
- Site `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_116b5ad62da48191b7723fea4deab4cd`, deployment `appgdep_6b2c1a640ac0819191d8f981f32441e5` at 2026-12-23T19:01:04.602403Z.270 external plus4 compiled exact, both HTML normalized exact and298/298 live grounding/797 receipts. Public URL/audience unchanged.

## Fifth ontology release · Site v117 (23 Dec 2026)

- Exact source main a3507009fc098726ba35b589a5e13c90f1eeb1cf, tree f6986250e9bf2c4b9e8fccae484216a3e719080a; code+mirror 11b35177ce98cab5a80183b3c523a98df8a2c0e4.
- Immutable public 515d0343a1e3e9aa6bc3494c8f0dff0db4caf62a and retained branch cb736c7e38e86a1dfa7e6b30f7a09d160da27083, identical 6c3c693c9bcc6065eb589712c6093c25713f908c (271 files/18,260,782B each). Every raw path in both origins exact; manifest 218d6716bde64d30e173d16f41c53cd9d1431c456df223d3257f322f601ab5ab; pinned Worker e0ac414c89a3442d00a6157634148f1d947f7dc047e5bdf4bfecd9c0264488e4.
- Site appgprj_6b278ecde3b4819195125940c5b036f1~appgver_c93bac706b6081918e6feadc42b08ef2, deployment appgdep_6b2c391e7acc81919ab2603b0ea2c583 at 2026-12-23T21:12:09.648465Z; 274 exact routes plus two normalized HTML, 301/301 grounding/798 receipts. Public URL/audience unchanged.

## Accessible fallback release · Site v118 (23 Dec 2026)

- Exact source main ae71ee00bad601da4e524e3237b10b392816baba, tree b7a688788dc2b5d41220c9559b094a80f88cd1de.
- Unchanged immutable public 515d0343a1e3e9aa6bc3494c8f0dff0db4caf62a and retained asset branch cb736c7e38e86a1dfa7e6b30f7a09d160da27083, identical 6c3c693c9bcc6065eb589712c6093c25713f908c (271 files/18,260,782B each). Manifest 218d6716bde64d30e173d16f41c53cd9d1431c456df223d3257f322f601ab5ab; pinned Worker eed0b43f443703e24db7cf0d4cbff3e93c60e96b58d8b5d4e5bd5aa14c067d85.
- Site appgprj_6b278ecde3b4819195125940c5b036f1~appgver_4a3d5555146481918dd66cfe54160e3f, deployment appgdep_6b2c4b42b2f88191b26f09b8daf10c9b at 2026-12-23T22:29:34.453629+00:00; 274 exact routes plus two normalized HTML, 301/301 grounding/798 receipts. Public URL/audience unchanged.

## Mahānipāta Sāma release · Site v119

- Exact main `752290e54aaf58e92745b5c88f47b1c1f4a98966`, tree `22b44a279330d8b74d4b085a46c29fb532d3e962`; code+mirror tree `2c36a0622f76e113b2ba41946a51ec0082e48fa8` before final docs.
- Immutable public commit `206d711922e00650bf77fa15dd8ba5cbcc084a57` and retained branch commit `7b60edf5c0c20d613d7e5998bf099f8600745d28` both tree `f2149f33a1ac2e05fda48f059e8c2276d02c09e0` (274 files,18,420,346B). All274 anonymous public raw paths exact SHA/bytes. Manifest `b7475dfe9d445ad499783205226f3e8907d1ffe3f48dcfe69ff6cb619c4329cb`; pinned Worker `fcdceff26b40c48c12c91b1a14bc1fbec0287baf0cc43e66ad2ba54181f1c218`.
- Site `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_8013f25b40c081918d218d2802dba3c8`, deployment `appgdep_6b2c67d7c484819180ca4b44c86f2ae4` at 2026-12-24T00:31:31.336454Z.273 external plus4 compiled exact, both HTML normalized exact and304/304 live grounding/770 receipts. Public URL/audience unchanged.

## Mahāniddesa chapter 7 · Site v150 (27 Dec 2026)

- Exact main `72fbbbbc71fb1c4d7eddcf17101209d92255666d`, tree `2b543522c8ebf42771cfb4a3b2fd6bcbdd69deca`; PR and main CI green.
- Public asset commit `6e6ff7ef51d1d69b868442505e920dcc6f4a7acf` and retained code asset commit `961d5dd2f1e94d6c1c2c877433dc8fef0f1463e2`; identical tree `597c86370ee78c350df553d4f69018b1012fe91f` (318 files each,23,041,904 B), 636/636 raw routes independently verified. Manifest `f6069e76c0fc817d0e9a87bdc1e6c1e82be5c441c7948d929db5aa307494c1ca`; pinned Worker `f08d6d936bb4eb86de2e84bfae6d4d9d4b2ecd3c94fd05980840c3e8f062944c`, 776,286 gzip B.
- Site `appgprj_6b278ecde3b4819195125940c5b036f1~appgver_202a9d1bcd048191b57b4d1a3d526005`, source `d6c7e9dff4bb3aca45811a5c66c634c9fd2dac46`, deployment `appgdep_6b31141728b48191885568ccfd854538` at 2026-12-27T13:35:30.179642+00:00. 320 exact routes and two host-normalized HTML, 410/410 grounding and 812 receipt occurrences, 203 ranked aliases. Quote-free public assets and public audience preserved.
