# Corrected performance and comparison

All frame tests ran from the built study in Chromium at 1440 × 900 on a laptop with hardware-accelerated Intel UHD Graphics through ANGLE and Direct3D 11. The mobile cases used 390 × 844, 2× device pixel ratio and 4× CPU throttling on the same laptop GPU. Physical phone performance remains unmeasured.

The paired captures use byte-identical public scene data for participants, scenery, switches and visibility. The harness asserts the displayed cell scales agree within 0.55 pixels. It waits for the current renderer's authored image dependencies to decode and confirms participant and scenery nodes exist before capture. The candidate gates its first draw on decoded terrain textures and the sprite atlas. The old harness could declare the map ready as soon as it saw a canvas, before all artwork or framing had settled. A request audit on the older build found no persistent missing image responses. Decorative details differ where B constructs the equivalent terrain, walls and water separately.

The timing runs disable the HTTP cache. The test uses the same pan path, absolute pixels per cell and moving torchbearer pair for each side of a board. Pan samples 72 display intervals and zoom and movement sample 54 each. Movement changes the torchbearer's cell every third interval. These are short scripted measurements. They include rendering and browser scheduling.

| Case | Actors | Ready, ms | Pan FPS | Zoom FPS | Move FPS | P95 pan / zoom / move, ms |
|---|---:|---:|---:|---:|---:|---:|
| current iceCave | 6 | 932 | 57.6 | 33.4 | 44.4 | 16.8 / 50.0 / 66.6 |
| B iceCave | 6 | 283 | 44.5 | 60.0 | 60.0 | 16.8 / 16.8 / 16.8 |
| current tavern | 6 | 916 | 60.0 | 39.0 | 54.0 | 16.8 / 33.4 / 16.7 |
| B tavern | 6 | 333 | 60.0 | 60.0 | 60.0 | 16.8 / 16.7 / 16.8 |
| current crossing | 6 | 840 | 58.4 | 20.9 | 53.1 | 16.7 / 83.3 / 16.7 |
| B crossing | 6 | 232 | 49.7 | 60.0 | 40.0 | 16.8 / 16.8 / 16.8 |
| current sailingShip | 6 | 865 | 58.4 | 40.5 | 49.8 | 16.8 / 33.4 / 16.8 |
| B sailingShip | 6 | 263 | 47.5 | 60.0 | 60.0 | 16.8 / 16.7 / 16.8 |
| current tavern dense | 30 | 970 | 52.7 | 26.8 | 49.1 | 16.8 / 50.1 / 16.8 |
| B tavern dense | 30 | 274 | 47.5 | 47.0 | 60.0 | 16.8 / 16.7 / 16.7 |
| current ice cave mobile | 6 | 3999 | 60.0 | 12.1 | 23.6 | 16.7 / 116.7 / 83.4 |
| B ice cave mobile | 6 | 803 | 52.7 | 60.0 | 60.0 | 16.8 / 16.7 / 16.8 |

B generally improved zoom and moving-token frame pacing. The current renderer panned faster on several boards, B's dense tavern zoom averaged 47 FPS, and B's forest movement run had an intermittent stall. Both implementations had low main-thread activity at rest. B submitted zero explicit scene draws during the captured idle intervals. The raw report includes P50 and P99 frame times, asset-readiness records, JavaScript heap, loaded textures, and draw calls. JavaScript heap excludes GPU memory.

## Mobile startup

The earlier 6.44-second result was one mobile emulation sample. In three fresh contexts on the older build, the median was **3.03 seconds** and the CDP script-duration counter reached **2.74 seconds** by the time the scene became ready. The older startup read about **6.39 MiB** of JavaScript. It bundled generation, the runtime compositor and a large catalog into the study path. The higher original reading could not be reproduced consistently. These measurements place the bulk of the reproducible delay in CPU-side browser work during startup.

The new build validates at a median **0.82 seconds** over two fresh normal startup probes with **0.60 MiB** of JavaScript. It loads a small precomputed encounter and a lossless atlas made by the existing compositor. The fixed comparative boards share a compact portrait atlas. The separate interaction course loads its larger atlas only on demand. The rules are still authoritative for route baking. This does not measure a future permanently customizable battlefield, which will need an incremental cache for newly composed appearances.

In a separate diagnostic probe, board construction took **196 ms** after data was ready. The atlas was ready at **225 ms** from navigation and terrain art at **520 ms**. Explicit texture warmup with a GPU fence took **42 ms**, asynchronous shader warmup **186 ms**, and the first draw call **236 ms** of browser-side elapsed time. The diagnostic serializes some normally overlapping work. The intervals are attribution clues rather than an additive breakdown of the original 6.44 seconds.

For a production pilot, keep independent battlefield loading, split renderer and scene manifests from the sheet entry, retain the existing art registrations, cache composed textures by appearance and orientation, and reuse terrain meshes and shader variants until a scene revision invalidates them. Track texture eviction and context restoration on real phones. The offline entries can cache those versioned artifacts through the same application worker once a pilot is authorized.

[Raw validation results](evidence/illustrated/measurements.json) · [Earlier build startup samples](evidence/amendment-before.json) · [Initial study results](INITIAL-PERFORMANCE.md)
