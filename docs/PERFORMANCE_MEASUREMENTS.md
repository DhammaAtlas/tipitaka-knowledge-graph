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
