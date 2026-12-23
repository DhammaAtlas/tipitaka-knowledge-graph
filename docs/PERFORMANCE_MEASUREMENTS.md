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
