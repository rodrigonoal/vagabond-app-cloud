# Rendering measurements

> The wave measurements below predate the [illustrated combat effects](../../combat/vfx/README.md).

## Key presses with a moving light

The original build is 99d5b319. I used the same saved 12 × 9 scene for each run, with a carried light, river, three props and one hollow. The browser was headless Chromium on Windows. The desktop viewport was 1280 × 840. The phone model used 390 × 844, 2× pixels and 4× CPU throttling. This is an emulation. There was no physical phone measurement or GPU throttling.

Each run alternates ten one-cell moves after one warm-up, one every 320 ms or later. Commit means the first observation of a changed marker on a frame tick. Paint estimates the following animation frame. Neither is a hardware display measurement. The frame samples include the wait for the state change and following idle frames. Use the tail column to see the hitch at input. JS heap snapshots can cross a garbage collection.

| Measurement | Desktop original | Desktop revised | Phone original | Phone revised |
| --- | ---: | ---: | ---: | ---: |
| Observed commit median, ms | 34.0 | 32.9 | 165.9 | 189.7 |
| Following frame median, ms | 49.1 | 49.3 | 169.2 | 198.5 |
| Frame interval median, ms | 16.6 | 16.7 | 16.7 | 17.0 |
| Frame interval p95, ms | 28.2 | 28.7 | 165.7 | 189.9 |
| Heap start → end, decimal MB | 51.5 → 64.9 | 51.2 → 58.8 | 41.6 → 69.7 | 42.3 → 67.1 |
| Loaded environment files | 9 | 13 | 9 | 13 |
| Decoded response bytes | 50,244 | 92,035 | 50,244 | 92,035 |
| Last environment response after navigation, ms | 1,166 | 1,162 | 3,789 | 4,226 |

The first candidate measured 266.7 ms on the throttled phone and 52.2 ms on desktop to the following frame. I kept an unchanged terrain plan and its outer apron mounted across actor moves, resolved animation distances once, and skipped constant depth and clipping keyframes. The last pass also removed a synchronous style read during travel. In the table above the original ran first. **The following frame took 29.3 ms longer on the throttled phone.** An earlier pair measured 233.6 and 233.8 ms respectively. Device load varies. The slower input response on this run remains a limitation even with the cached layers.

## Two-window session

The standard session harness takes 20 samples per operation after warm-up. These numbers include the additional art and motion, after static terrain memoization and before the last travel and difficult ground refinements. They measure propagation to the public view, independent of how long the interpolation runs. Both runs excluded private desk content from offline presentation.

| Operation | Original median / p95, ms | Revised median / p95, ms |
| --- | ---: | ---: |
| Normal move | 68.4 / 82.6 | 47.8 / 66.4 |
| Lit move | 49.8 / 65.6 | 62.3 / 75.2 |
| Lit turn | 46.9 / 72.7 | 34.1 / 47.8 |
| Lit HP change | 24.2 / 27.2 | 24.4 / 29.8 |
| Discovery reveal | 33.6 / 47.0 | 34.4 / 37.5 |
| Switch a lamp | 53.8 / 83.0 | 56.6 / 71.9 |
| Switch encounter | 230.5 / 414.3 | 176.9 / 286.0 |

The stress scene contains 90 tokens on 19 × 15 cells. Panning 90 frames measured 34.6 → 43.9 fps. Alternating zoom buttons for 24 frames measured 15.7 → 24.8 fps. The browser did not sustain 60 fps on that stress case. Input stalls, dense labels at small scales and the cost of relighting remain constraints. The normal sheet startup script payload changed from 2,799,060 to 2,805,242 bytes in this pass.

## Public effects during recording

I recorded five GM commands in a 23-participant scene, covering sphere, cone, aura, line and wall. A browser event timestamp and a mutation observer measure delivery from the GM click handler to the public wave element. The figures exclude automation overhead before the event and end before display scanout. Each command produced exactly one public wave. Cosmetic playback left the saved state intact.

| Public window | Delivery median and range, ms | Frame samples | Interval median / p95, ms | Reported heap, MB |
| --- | ---: | ---: | ---: | ---: |
| Desktop, square edges | 18 (13–18) | 228 | 33.3 / 50 | 139 |
| Desktop, rolling edges | 24 (18–31) | 210 | 33.3 / 50 | 188 |
| 390 × 690, 4× CPU, square edges | 130 (110–142) | 285 | 16.7 / 50 | 139 |
| 390 × 690, 4× CPU, rolling edges | 212 (178–300) | 247 | 16.7 / 50.1 | 199 |

The [rolling wave](living/wave-comparison.jpg) keeps the frame intervals close to the earlier recording. Delivery took longer, particularly in the throttled browser. The runs happened at different times with different machine load and the last pair disabled Playwright tracing. Each row represents only five commands. The delivery measurement ends at insertion of the wave canvas, before its first draw. Samples include the browser-managed fade and recording overhead. The two viewports cover different pixel areas. The browser reports coarse heap figures here. A single reading cannot establish peak allocation or long-term stability.

Before the rolling wave change, the complete local web distribution went from 605 files and 45,204,288 bytes to 651 files and 45,598,607 bytes (+0.87%, uncompressed). Of the increase, 346,887 bytes are in the environment directory. The miniature directory stayed at 31,230,324 bytes. Review images and recordings stay in the source tree.

## Reproduce

Build the original and revised web apps in separate roots. From the revised root, run the same harness once with MEASURE_DIST pointing at the absolute original dist directory and once with the variable unset. Change the output paths for the second build. Run without other browser suites.

```powershell
node --import tsx scripts/player-art/environment-motion.mjs test-results-art/phone-control
node --import tsx scripts/measure-session.mjs test-results-art/session-control
node --import tsx scripts/measure-session.mjs test-results-art/light-control lit
```

The desktop/phone run measures keyboard input. The separate browser suite uses touch to drag, pinch, pan and fit. The contact masks, terrain and shadows reuse the installed artwork. The source plates, evidence and WebM files under docs are excluded from the web distribution.
