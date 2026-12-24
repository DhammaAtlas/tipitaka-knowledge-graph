# Browser performance measurements (Golden Dhamma Armillary)

The visual target is responsive interaction and a smooth ~60Hz presentation. A
headless CI runner using SwiftShader is not a calibrated GPU benchmark. The
release gate samples the real native Chromium page's `requestAnimationFrame`
callbacks, not actual on-screen paint/presented frames or GPU render completion.

The ordinary strict-locale browser suite continues to verify viewport layout,
verified source receipts, real pointer hits, reduced motion, portal entry/exit
and the SVG fallback. Its performance subset temporarily enables normal motion
to sample the moving armillary, restores reduced motion for the deterministic
layout and interaction checks, and collects:

- Desktop macro idle at 1440px and 1920px; mobile macro idle at 390px (real WebGL).
- A trusted pointer click on the Taṇhā concept label while the main-thread
  workload includes local receipt/overview hydration.
- A trusted pointer click on the Dhammapada book label through the portal
  expansion, plus a separate sample of the settled desktop portal.
- A trusted verified semantic-edge click in the actual SVG fallback, as a
  distinct non-WebGL sample.

The frame probe runs 1.8 seconds for idle/fallback and 2.5 seconds during
concept/book interaction. It records median, p95 and maximum consecutive
callback intervals, first callback delay, average callback cadence and counts
exceeding 20ms, 33.3ms, 50ms and 100ms. A capture-phase trusted native click
listener and a MutationObserver correlate the exact selected ID with the
existing React commit and next RAF timing. Application timings are handler to
commit/callback; native-observed timings include event arrival/dispatch and
observer delivery. Neither is a paint measurement. No production performance
instrumentation is added; the browser probe lives only in the automated test.

The 16.67ms target is reported, **not** asserted universally. Until repeated
native runs establish a representative baseline, coarse regression gates
reject callback starvation, severe pauses and stalled click commits:
idle min 8 intervals, median <=180ms, p95 <=500ms, max <=1800ms; interaction
min 6 intervals, median <=240ms, p95 <=800ms, max <=2500ms. First callback
limits are 1000ms idle/1800ms interaction. Native click limits are 500ms
handler-to-commit, 1500ms next RAF, 1000ms event-to-observed commit and 2000ms
event-to-observed callback. Background-tab or invalid samples fail, and
thresholds are checked against the exact selected identity, not stale DOM
values.

CI logs retain the observed distributions and browser context. These are
catastrophic-regression guards, not performance acceptance at 60fps or proof
of sub-16ms clicks. Compare observed results across the same native runner;
tighten thresholds based on repeated measurements. For actual painted frames
or GPU timings, use a representative physical desktop/mobile device and
Chrome's Performance trace rather than infer paint from callback cadence.

Run using the existing native Chromium smoke setup:
`node --test scripts/browser-frame-metrics.test.mjs` and
`node scripts/strict-locale-browser-smoke.mjs`.

## Persistent renderer and graph publication regression (PR A)

The macro view starts from the verified core manifest alone: its book galaxies
and visible attestation filaments aggregate existing evidence; exact headings,
semantic edges and passage records are fetched only on a relevant action.
A cold page test waits beyond the old 350 ms timer and requires zero title or
full collection requests. The native test then clicks Taṇhā, Dhammapada and
Jātaka and verifies both the original canvas identity and the unchanged scene
initialization serial after hydration and return. The previously existing
locale, pointer, receipt, coverage and frame limits remain in place.

For loader timing, run the exact generated asset replay:
```sh
node scripts/benchmark-loader.mjs --scope book-jat
```
The workflow uses the five-shard book-snp scope for a bounded CI run, and compares against the pinned v119 loader using the identical
verified report and shard bytes; subsequent corpora report their own timings.
Cold core, overview, shard, warm shard and multi-shard scope measurements
include file read/JSON decode and JavaScript publication, not network or GPU
paint. The graph ID and anchor fingerprints must match. The publication index
validates each new partition independently and updates the affected ownership,
edge, adjacency and membership records. Public immutable Map/array snapshots
still require linear materialization once per changed revision; this is not a
claim that every snapshot allocation is constant-time.

Active selections, explicit scope loads and requested summary/path results may
pin partitions to retain their exact receipts. When released, committed
inactive partitions are LRU-bounded (12 full shards and 24 overviews); parsed
source memory uses a separate bounded LRU. A deliberate full-corpus scope can
exceed the inactive-cache count while it is in use, rather than silently
dropping data. CI prints bounded loader timing diagnostics at the native
interaction checkpoints, not in the animation loop. This does not establish
60 FPS; the subsequent independent rendering/picking/search work is required
before the final performance sprint can be assessed.

### Initial decoded-asset replay (24 Dec 2026, private candidate)

One contended local run per implementation, exact v119 immutable shards, with
identical node/edge/anchor fingerprints (not network or browser paint):

| Scope | Requests each | v119 loader | Incremental loader |
| --- | ---: | ---: | ---: |
| Five physical Sutta Nipāta packs | 5 | 7,503.7 ms | 2,259.4 ms |
| 25 physical Jātaka packs | 25 | 113,760.3 ms | 13,252.5 ms |

The Jātaka scope retained 5,879 nodes, 8,470 edges and 5,049 anchors including
the previously opened Dhammapada shard. Single-shard timing in that same trial
regressed (1,357 → 3,123 ms), while the cached call was 0.111 → 0.101 ms with
zero requests. These are single trials during concurrent work, not a calibrated
speed claim. The browser regression checks scene/canvas identity independently;
repeated CI/native observations are necessary to establish latency improvement.

### Native targeted regression, private candidate (24 Dec, 10:35 UK)

A genuine 1440 × 900 SwiftShader/Chromium run against the same v119 corpus
kept the exact native canvas and the scene initialization serial at 1 during
cold Taṇhā selection (131 → 175 displayed nodes; 0 → 45 displayed verified
edges; 44 headings), exact bilingual dhp216 receipt, both Dhammapada and
25-shard Jātaka portals, and return. Taṇhā kept the single initial content
build; the fixed scene was updated in place. Portal layouts are still
scope-specific content rebuilds, not renderer/scene constructors. Returning
from either portal kept the inspector closed and fetched no additional full
collection; explicit manual zoom retained the ability to request evidence.

Measured selected-event-to-next-RAF callbacks **on this contended software
renderer**, not painted frames: Taṇhā 1,513.8 ms, Dhammapada portal 839.8 ms,
Jātaka portal 1,147.3 ms; Dhammapada and Jātaka returns were 4,750.5 ms and
8,741.3 ms respectively. These remain slow observations: they do not establish
a click-speed improvement or 60 FPS. Do not treat this targeted lifecycle test
as the complete CI browser suite. The PR B picking/RAF work and comparable
native CI samples must quantify the remaining performance cost.

The extra manual-zoom probe observed a genuine new Udāna body request only
after pressing the user's zoom control, with the inspector open, loading
complete and the original canvas retained. Its additional assertion that the
camera must *remain* at micro zoom after automatically focusing the selected
concept timed out: the focus settled at the meso distance instead. This is
recorded as an exploratory assertion failure, not a passed micro-tier test.
The standard CI manual zoom/label and exact receipt checks remain required.

## PR A verified hosted/live results — 24 Dec 2026 11:14 UTC

[PR #28](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/pull/28), code
`af6f3953cddcf701b30705c6eea2e67f84cadcb8`; exact [main CI](https://github.com/DhammaAtlas/tipitaka-knowledge-graph/actions/runs/51571206710)
(job 159390103115), feature 51567572114, PR 51567585093: all green.
Site v120, deployed source `d42b1efcb68542cd16c446921825d1d1fe4db1f8`,
deployment `appgdep_6b2cfd18a8d88191af432738554ad641`; 279/279 routes checked
(277 exact, 2 exact original HTML with a recognized appended host script).
304/304 public MCP grounding checks, 770 receipt occurrences, 38/38 alias
checks; Dukkha returned exact 83 collections, 569 edges and 305 samples,
60,570 compact UTF-8 bytes. Actual Sāma reader rendered the bilingual source
with both native links. 550 local tests passed plus exact feature/PR/main CI.
Corpus graph, report, immutable public asset commit and asset mirror unchanged.

| Native CI observations | v119 baseline | v120 (PR A main) |
|---|---:|---:|
| Taṇhā trusted click event → observed RAF | 266.9 ms | 59.5 ms |
| Dhammapada trusted click event → observed RAF | 77.5 ms | 49.8 ms |
| 1440 desktop idle median / p95 | 66.7 / 116.7 ms | 33.3 / 66.7 ms |
| 390 mobile idle median / p95 | 50 / 66.6 ms | 16.7 / 33.4 ms |
| Five-pack loader replay (same 5 requests, identical graph hashes) | 435.599 ms | 97.523 ms |
| Single-shard replay | 52.210 ms | 69.969 ms |

Native baseline job 159322978427 and candidate job 159390103115 used the
same CI harness and software renderer but separate hosted runs; no GPU paint
or universal 60 FPS claim. Earlier contended local observations remain in
this log, including a slower Taṇhā click and portal returns. Exact Worker
gzip 894,419 B; Web 20,378 B/MCP 13,129 B gzip, unchanged data pins.
The same native canvas and initialization serial 1 survived Taṇhā, DHP and
the complete Jātaka portal and return; zero eager startup title requests.

## PR B candidate acceptance

The 11:30 engineering slot preserves all verified corpus and PR A gates.
Measure native trusted input and long-task observer records, including
overlap from the actual click through the observed interaction sample. Reject
any >200 ms recorded Long Task on native Taṇhā/Dhammapada/Jātaka clicks,
rather than interpreting long RAF intervals as main-thread tasks. Test
global search with actual input on both 1440×900 and 390×844, verify zero
unrequested title/body requests, separate computation time from observation
latency, and require <25 ms query processing, <15 ms cached processing.
Explicit Search all titles is an intentional action. Test full coverage
separately from default search. Retain original locale, fallback, receipt
and performance checks. Results remain candidate only until exact CI and
live verification.

Observed exact pre-PR-B PR A local native baseline (Chrome for Testing
159.0.8154.112, the same search harness, fresh pages and disabled HTTP cache,
950 ms observation after matching query, concurrent cloud CPU): 1440×900
44 unrequested title requests, 287.2 ms trusted input-to-observed match;
390×844 27 titles, 450.0 ms. Neither sampled window includes the entire
possible 83-title burst. No body fetch observed. The previous v119 live
fallback audit separately observed all 83 title downloads across the test
session; phase windows are not interchangeable.

Private intermediate PR B local native desktop observed zero title/body
requests and 31.9 ms computation (303.8 ms input-to-observed match) under
concurrent copy/build/tests, exceeding the 25 ms computation gate. The
subsequent refinement skips impossible native-reference route scans for
plain concepts and caches platform-default title collation and verified
scope memberships. Re-test without changing the acceptance threshold.
The initial index is built separately from query computation.

A full-loaded-graph diagnostic (15,258 actual nodes, 40 queries) preserved
existing non-book result ranks/IDs (identical hash); prior median 909.7 ms
versus incremental index intermediate median 24.5 ms (p95 75.2 ms; max
206 ms under contention). Core-only intermediate query median 0.824 ms,
p95 18.97 ms (100 queries); not a universal bound. Native final gates
control release. A true native same-canvas targeted renderer proof recorded
viewport layout reads 4→4 during 1.8s stationary sample; 156 real macro
filaments, one real hover built 1,443 actual projected samples for 39 nearby
curves and 1,260 segment checks; subsequent nearby hover and summary arc
click reused projected samples. The click opened the exact DHP/Nibbāna
18-attestation dossier; 390×844 Sinhala retained legal label bounds and
no overlap on the same renderer. These are measured geometry/picking
counts, not GPU FPS. Canonical-orb instancing has not been claimed because
the existing distinct materials, rings and hit targets require additional
native validation.

### Final refined native search candidate (local, 24 December)

| Actual trusted search | PR A title requests in same sampled window | PR B unrequested title/body requests | PR B query compute | Cached query compute |
|---|---:|---:|---:|---:|
| 1440×900 desktop | 44 | 0 / 0 | 6.6 ms | 1.8 ms |
| 390×844 mobile | 27 | 0 / 0 | 0.8 ms | 0.4 ms |

Input-to-observed matching option, end-to-end observation (includes actual
browser dispatch and CDP sampling): desktop 287.2→238.7 ms; mobile
450.0→106.3 ms. Local Chrome for Testing 159.0.8154.112 under varying CPU
load, not an INP benchmark. The intentional desktop opt-in explicitly fetched
all 83 title shards (83 unique requests) and zero full collection bodies;
all 83 title coverage displayed. Both processing thresholds passed on both
viewports after the refinement. No claim about a completed full native PR B
frame/long-task release until those exact acceptance tests and main/live
CI succeed.

The integrated local strict native test then failed the unchanged 1920px idle
callback sampling gate before reaching the new native click Long Task checks
(`RAF interval samples required`: no consecutive sample during the 1.8-second
window). The full renderer regression and 60 FPS objective are **not passed**.
A separate concurrent source verification/Python test ran during this local
sample; contention is a plausible factor, not proof of the cause. Keep the
failure recorded and repeat on an isolated runner; investigate actual frame
starvation without relaxing the gate. Do not promote this candidate yet.

### Controlled follow-up of the failed local 1920 sample (12:02 UTC)

The exact v120/PR A baseline, rebuilt to its identical shipped JS asset
`index-DDaz24kN.js`, also failed the same fresh 1920×1080 Chrome-for-Testing
159 SwiftShader headless-shell probe: **zero** consecutive intervals,
first callback 3296.4 ms, 0 observed Long Tasks, native scene serial 1.
PR B's previous isolated attempt gave one interval 1416.6 ms, first
1690.2 ms and 0 observed Long Tasks. Both are failures, not a speed claim;
the local headless environment does not reproduce the already-verified
hosted PR A cadence. Do not loosen the hosted regression or native click
Long Task gates. A separate private diagnostic-only renderer.info read
on PR A (same visuals, reduced motion) measured macro 1920 render frame27:
231 draw calls, 96,642 triangles, 2,402 points, 6,336 lines, 24 geometries,
2 textures, 1,333×750 framebuffer and 24 visible labels. Scene traversed
241 Mesh, 133 Sprite, 2 Points, 8 LineLoop and 4 LineSegments objects
(including non-visible objects; actual render calls distinct). After a
real Taṇhā click the 1920 frame had 68 calls / 34,646 triangles, 44 headings.
No valid mobile GPU measurement from this run (resize had not yet committed).
Private renderer diagnostic was removed from baseline source immediately.

### Canonical orb batching follow-up (12:06 UTC, private candidate)

The fixed canonical concept/person spheres now use at most four visible
InstancedMesh material/geometry buckets (lit/dim and low/high detail) with
per-instance diffuse and emissive tint. Real graph-root proxies retain the
exact orb bounding box, identity and analytic sphere raycast; the batch
graphics themselves do not introduce new pick targets. Distant macro sphere
geometry uses 10×8 segments and macro rings 8×32; portal/high detail
remain 14×11 and 32×32 respectively. Existing halo, ring and globe
appearance retained. Incremental fixed coordinate/style updates update
only dirty batch matrices. Renderer.info diagnostics are sampled every
500ms, not written on every RAF.

Native exact 1920×1080 reduced-motion candidate measurement: actual native
scene, 119 canonical instances in **1 draw object**, 113 total render draw
calls (PR A 231; −51.1%), 72,302 rendered triangles (96,642; −25.2%),
2,402 points and 6,336 lines unchanged, 24 geometries / 2 textures unchanged.
Framebuffer remains 1,333×750 (same pixel budget). 12 book glazes, 156
actual attestation curves, no fabricated semantic edges at startup,
24 real English labels without overlap or clipping. These are geometry
and draw-work measurements, **not FPS**.

Full Chrome for Testing 159 (as distinct from headless-shell) was also
attempted locally but the browser process aborted because the sandbox
prohibits its process-singleton socket; no full-Chrome comparison is
claimed. Hosted CI uses its actual Chrome runner, with both old frame
guards and new click Long Task guards unchanged.

True native sphere selection follow-up at 1440: actual projected Taṇhā
sphere on the canvas (not HTML label), native mouse move showed Craving
tooltip; physical press/release opened the matching dossier, actual DHP
title/body hydration, same canvas/serial1 and one initial content build
(with one in-place update), 119 instances in two material buckets, 44
headings, 39 visible nonoverlapping in-bounds labels. Render frame26:
29 calls, 39,326 triangles, 2,402 points, 6,336 lines, 24 geometries /
2 textures; no fallback or shader errors. 1920 macro capture was slow
but actual renderer counter and label state were obtained before capture.
The strict suite now additionally asserts the real instance count equals
eligible canonical nodes, draw-object count <=4, real renderer.info
counters, and the native canvas sphere hover/selection.

Integrated exact local 311 web tests with zero failures/skips, 16
frame/sharding tests, prior same-source 25 MCP tests and 304/304 stdio
grounding (770 receipt occurrences); graph and verification report
recomputed exactly unchanged. Worker 1,454,326 raw / 899,699 gzip bytes
(unchanged Web 20,378/MCP 13,129 gzip and immutable public manifest).
The local serial Python test process was stopped after 26 passes due to
time and CPU constraints; full exact hosted Python CI remains mandatory.
The feature branch, when staged, is a CI candidate, not a production
release: main and v120 stay untouched until full exact hosted native,
locale, source, budget and grounding gates green.

Final orb-batched isolated non-reduced-motion 1920 local shell probe:
14 callback intervals; first 338.7 ms, median 91.65 ms, p95/max
6,783.1 ms, elapsed 8,147.4 ms, 1.76 callback Hz; observed Long Tasks
158 and 92 ms (neither >200 ms). It still **fails** the unchanged
local frame regression guard. Verified PR A on this same constrained
native headless-shell environment had zero intervals, though previously
green on the native hosted runner. The final candidate has no known
functional or data failure and materially less measured geometry work;
only an isolated feature PR is used to run the authoritative full hosted
native CI suite against exact code. Absolutely no main promotion or
deployment on a failing hosted gate, no threshold change, and no 60 FPS
claim. The source/corpus gates and budget checks are unchanged.
