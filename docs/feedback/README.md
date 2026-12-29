# Animation, effects and frame pacing

Reviewed on 29 December 2026 on develop. The comparison starts at 0dac05b0 (v1.4.6). The last application change is c63461aa. No sprite assets, character designs, game rules, resources or settings changed. The new data in the presentation protocol describes visual cues only. No deployment was performed for this amendment.

![Player presentation before and after the fixes](comparison.png)

The comparison uses identical scale and explicit condition sharing. This is why the old Rage accent is visible in the first row. The original missing accent with default publication is covered separately by the public projection test.

## What changed

| Finding and evidence in the original build | Correction and verification |
| --- | --- |
| The idle timer could change poses even while a card continued showing the old texture. The WebGL batch flushed before the last card's corners and UVs were written. A Rage eye callback also replaced the anatomy watcher. | 41a4b49a flushes after card updates and retains the eye watcher. Ordinary chest cycles last 2.7–3.95 s, with independently seeded 3–7 s blinks lasting 140 ms. The two 30 s idle samples showed changing textures at fixed horizontal coordinates for all four heroes and a bat. Specialized wing, heavy, flame and still profiles remain distinct. No artificial eyes are added to creatures without an eye anchor. |
| Rage depended on publication of the entire condition list. Its ring used the committed box even while the actor interpolated. The old Hex mark identified the target only. Prepared breath had no persistent presentation cue. | c59a191f derives the permitted accents from confirmed state. Red eyes and ring require live Rage. Violet eyes require a Witch's current enemy assignment or a unique matching sheet target. An arbitrary timed target effect cannot identify a caster. Readiness requires the Draken portrait and prepared state, with explicit condition sharing for players. The snout uses the existing face reference and a mirrored offset. c63461aa skips offscreen wisps. |
| Impacts did not move monster cards. An outcome category alone could not distinguish resistance with damage from no loss. On a slow draw the first contact could already be over. | 28feef8c tags only recipients whose HP actually fell. 5b1df989 allows a missed contact to register once within 300 ms. c63461aa follows moving targets. Recoil lasts 190 ms, peaks at 2.8 native pixels and restores the transform. Manual “Show effect” is visual only. Actual attack and spell workflows still await confirmation. |
| A range stencil without its axis and bounds produced generic area feedback. A hatchling used the long-necked dragon socket at foot level. | 28feef8c and c63461aa retain the resolved aim and bounds, clip an advancing fan against disclosed cells, and use the hatchling's upper head. Cold Draken breath covered 13 cells, reducing both selected bats from 100 to 95 HP. The real hatchling's 30-foot action displayed 31 cells in both windows with no damage from playback. |
| A confirmed form changed immediately. In the first smoke pass, the top of a leaning card still cut through the fog. | 28feef8c prepares the new texture and swaps under 13 local wisps at 360 ms of an 840 ms envelope under normal load. c63461aa accounts for card depth, honors suppressed public transitions and handles profile changes on the same actor. The replacement and return were checked frame by frame. Gameplay never waits on the cloud. |
| Weapon and spell anticipation, very short steps and impact recovery were hard to distinguish. | 28feef8c and 5b1df989 retain the authored contact pose and separate windup from recovery. Ordinary attacks use 500 ms, heavy attacks 720 ms and ordinary casting 710 ms plus delivery where applicable. An ordinary one-cell walk receives about 66 ms extra. Independent animation jobs use elapsed time and cancel on suspension. |

Only existing cone descriptors generate a fan. Where a manual resolution has no measured aim, the first confirmed recipient supplies a display direction. That does not choose recipients or change damage. No geometry was invented for text-only dragon options. Hidden targets cannot provide a public aim. Tests cover 24 headings, two pitches, one- and four-cell footprints, map edges, elevations and fire, cold and shock. The live hatchling action used the GM's **Play effect** control. Its generic magic color comes from that action's available descriptor.

## Playback and checks

The local delivery includes a paired 1× HTML player with 2,484 timestamped browser frames after the fixes and 695 before. Select a chapter to play it, the arrows to step, or a pane to inspect the full 1440 × 900 capture. The two windows use a common clock. Sampling is irregular and the original run has fewer samples. Frame capture adds overhead, so these captures are excluded from the performance comparison. The final Transform and Dragon chapters come from separate reruns after the depth and head corrections. No review video is generated or tracked.

* **Rage and Return** cover activation, a cancelled private drag, four committed directions, zoom, rotation and ending Rage. A second presentation opened mid-Rage. Of 256 GM and 251 player sampled ring frames, none differed horizontally from the rendered root. The visible eye overlay also had zero measured horizontal error.
* **Hex and Charge** show assignment, movement, reversal, clearing Hex, preparation and consumption. A cancelled resolution preserved the prepared state. The local package also contains the private area preview, a late arrival, reconnect and scene changes.
* **Cone, Dragon, Combat, Results and Defeat** show real targeting and confirmation, an ordinary spell, attack, manually illustrated miss and immunity, consecutive hits and a lethal attack. In each window the last bat had four recoil episodes corresponding to the ordinary hit, two displayed hits and death. The miss and immunity had none. No caster recoil was detected.
* **Transform** shows the druid becoming a giant bat and returning. The player reloaded after the transition and both views switched away and back. The hidden bat stayed unpublished. A separate test delivers two confirmed fixture hits during actual travel, then repeats the first stamp and checks that there are exactly two peaks and no final drift. Reduced motion produces no displacement.

## Measurements

Node 24.24.0, Windows, i7-11800H, Intel UHD Graphics via ANGLE D3D11, Chromium 159.0.8154.6, 1440 × 900 per window, DPR 1. The local GM Desk and its authorized presentation run in separate browser pages with background throttling disabled. The fixture in 9bdbf157 has four heroes, 14 enemies including duplicates and one hidden bat, three props, a light, rain and raised terrain. The larger variant has 38 enemies. The performance fixture begins with Rage, assigned Hex and prepared breath. Camera and zoom match within each comparison. The GM-only run precedes the paired run in the ordinary fixture.

Each row shows p50 / p95 / p99 milliseconds between submitted draws. Long tasks are browser tasks of at least 50 ms, shown as count and maximum duration. Each phase has one comparable unprofiled run per build. Idle lasts 30 seconds. Movement consists of eight alternating drags and keyboard steps. Combat includes two casts, two attacks and two transformations. Frame intervals include normal interaction overhead. They do not measure display scanout.

| Workload | Before | After | Long tasks before → after |
| --- | --- | --- | --- |
| GM alone, idle | 16.6 / 19.2 / 20.5 | 16.6 / 17.7 / 18.6 | 0 → 0 |
| GM alone, move | 16.6 / 50.1 / 135.1 | 16.5 / 29.9 / 85.1 | 10 × max 121 → 2 × max 80 |
| GM alone, combat | 16.5 / 52.2 / 90 | 16.5 / 38.2 / 68.5 | 14 × max 133 → 6 × max 81 |
| Paired GM, idle | 16.5 / 24.6 / 26.8 | 16.6 / 17.9 / 18.7 | 0 → 0 |
| Player, idle | 33.3 / 36.8 / 44.7 | 32.8 / 35.6 / 37.1 | 0 → 0 |
| Paired GM, move | 18.1 / 41.4 / 127.2 | 16.6 / 31.3 / 86.8 | 9 × max 110 → 3 × max 88 |
| Player, move | 33.2 / 88.5 / 142.1 | 33.2 / 63.1 / 106.4 | 2 × max 102 → 2 × max 89 |
| Paired GM, combat | 20.6 / 56.4 / 88.9 | 16.4 / 45.4 / 86.2 | 22 × max 136 → 8 × max 95 |
| Player, combat | 33.5 / 85.8 / 119.6 | 33 / 74.2 / 109.5 | 0 → 1 × max 78 |
| 38 enemies, GM idle | 16.7 / 24.6 / 26.8 | 16.6 / 18.2 / 19.1 | 0 → 0 |
| 38 enemies, player idle | 33.3 / 36 / 49 | 33.1 / 36.1 / 38.4 | 0 → 0 |
| 38 enemies, GM move | 18.9 / 68.6 / 172.6 | 16.8 / 31.2 / 104.7 | 10 × max 182 → 7 × max 112 |
| 38 enemies, player move | 33.6 / 124.4 / 183 | 33.2 / 79.5 / 127.2 | 2 × max 123 → 2 × max 107 |
| 38 enemies, GM combat | 17.4 / 71.8 / 146.6 | 16 / 55 / 84.8 | 28 × max 240 → 9 × max 106 |
| 38 enemies, player combat | 33.6 / 116.9 / 178.3 | 32.9 / 81.2 / 128.8 | 0 → 1 × max 83 |

## Costs and limits

The GM reached the idle target. **Movement, combat and the secondary window still miss the 20 ms p95 target.** The player page ran near 30 Hz under Chromium even with background throttling disabled. Warm ordinary GM tasks over 50 ms during paired movement and combat fell from 31 to 11, with the largest falling from 136 to 95 ms. The same two phases had three long tasks on the player side versus two before.

* **CPU and GPU.** Baseline sampling identified repeated Three.js draw submission, layout reads and shadow work. An intermediate profile also exposed pixel readbacks. 07d660a7 reuses idle shadows, batches indicator reads before writes, avoids measuring closed MUI selects, and uses a readback-friendly canvas for pose work. The original shared renderer CPU profile attributed about 791 ms to a Three.js submission site and 342 ms to the closed-select path. The final trace still samples approximately 583 ms at the Three.js site, 367 ms in pixel readback and 300 ms in texture upload. The browser may share a renderer process across windows. CPU samples should not be added across them.
* Separate WebGL timer-query runs gave GM GPU p50 / p95 of 2.97 / 10.81 ms before and 3.03 / 4.52 ms after. Player results were 7.27 / 17.03 and 7.20 / 10.77 ms. The profiling runs used four and seven idle seconds respectively, followed by the same actions. These measure GPU work around drawing callbacks. They exclude presentation and are diagnostic only.
* **Interaction.** GM paired drag input to actual preview submission p50 / p95 changed from 25.6 / 44.9 ms to 26.7 / 43.9 ms. Input to the next grid draw across keyboard and pointer events changed from 3.6 / 113.2 ms to 3 / 50 ms. Ambient draws can precede feedback. Chromium Event Timing through the next paint for the final paired run measured 96 / 216 ms over nine movement interactions and 80 / 176 ms over 32 combat interactions. The 100 ms goal is missed in the tail. This observer was added after the initial baseline. Only the submission and next-draw measures have original movement values.
* **Opening and switching.** A separate camera run covered toggling the inspector, zoom, panning, rotating, three switches away and back and leaving the map. Camera p95 fell from 101.8 to 66.1 ms for the GM and from 144.3 to 113.1 ms for players. These navigation runs overlapped the soak. Switching through an empty encounter includes intervals when nothing redraws. Browser long tasks still reached 300 ms on the GM and 370 ms on the player during switching. A fresh player startup peaked at 402 ms versus 491 ms originally. Cold initialization and scene changes remain visible stalls. The camera test left a cached GM workspace with zero scheduled draws.
* **Resources.** At the end of paired idle the GM snapshot changed from 164 calls and 42 textures to 102 and 34. The player changed from 39 and 29 to 42 and 29. Calls fluctuate with shadow passes. At paired combat end the GM reported 38 scene objects, 36 pooled card and shadow materials, 19 geometries, 34 textures and 41 active effect instances. The player reported 38, 26, 18, 29 and 41 respectively. Counts are periodic samples, not peaks. Paired combat heap snapshots changed from 127.9 / 130.8 MB to 126.9 / 128.6 MB. Reopening reached 182.3 / 182.8 MB before collection. Heap and DOM counters may cover both pages.
* **Updates.** Neither view had React commits in paired idle. Each sent ten existing heartbeat messages in 30 s, totaling 440 and 460 serialized characters respectively. The final paired GM movement and combat phases recorded 34 and 82 React commits and 10 and 18 messages respectively. The combat messages totaled 28,532 serialized characters. No pose, blink, smoke or particle stream was added.

## Sustained run and automated checks

The 1,800.102 s local session completed 96 moves, 12 casts, 12 attacks, eight shape changes, two player reopenings and two tactical/diorama round trips. It ran on the intermediate build after 28feef8c while later tuning, builds and tests continued. Use this run for stability only. The final isolated production benchmarks above include the subsequent fixes. There was no page error, lost context or input lockup in the soak. GM geometry, texture and heap samples at the ends of rounds ranged over 17–19, 30–36 and 84–103 MB. Player textures stayed at 30–31. Both ended with one live renderer, one observer and twelve tracked listeners each. There was no sustained upward trend. During concurrent work long tasks reached 611 ms GM and 729 ms player. Those outliers include reopening and should not be interpreted as normal warm performance.

* `npm run test:integration` passed 83 tests including lint and type checking. `npm run build` passed on the final source, with the existing Vite chunk-size warning. The focused Vitest run passed 197 tests across 14 files, including outcome handling, projections, aiming, movement and timing at 30/60/120/144 Hz.
* Across the original runs and targeted reruns, 34 distinct Playwright cases passed. The eight-target public impact test with 96 remains measured 13.7 ms median and 19.6 ms p95 from the GM button click to the first public effects draw across 24 samples at three zoom levels. Browser checks covered idle, class controls, cast, travel, combat effects, crowd and selection suites plus the new moving-hit test and two recovery cases. The combat effects tests require a fresh Vite development server because they import the live renderer module by URL. An optimized static preview lacks that source path and a hot-reloaded server can expose a different module instance. Both cases passed on the fresh server. The simulated WebGL draw failure returned tracked contexts, listeners, observers and scheduled frames to zero before the low-effects retry. That retry reopened with one renderer and one observer. The stairs and rain case checked effects on and off and undo. The private drag and cancellation path preserved the player's committed position.
* Desktop, laptop, tablet and phone layouts included Portuguese and English controls, mouse and emulated touch, tactical and diorama views and reduced motion. The recordings use Portuguese. Physical phones, high-refresh panels, Safari, Firefox, cloud transport, the diagnostic legacy DOM renderer and individual monster variants without reliable facial anchors were not independently validated. The measured player performance applies to the local Chromium two-window setup.

## Reproduce

Use Node 24 and a fresh run name for each invocation. Serve the built web app on the specified preview port. Run the same measurement driver from f196b5a8 against each server. The script creates an isolated Playwright context, installs only its own campaign fixture, and writes under `node_modules/.cache/feedback/<run>`. The reference run used a static production build for performance and a `league-test` build for diagnostic frame samples.

```powershell
node --import tsx scripts/measure-feedback.mjs ordinary 4311 0 30
$env:PAIR_ONLY = '1'
node --import tsx scripts/measure-feedback.mjs larger 4311 24 30
$env:FEEDBACK_PROFILE = '1'
node --import tsx scripts/measure-feedback.mjs sampled 4311 0 7
```

In a fresh shell, set one of `NAVIGATION=1`, `SOAK=1`, `REVIEW=capture`, `REVIEW=dragon` or `REVIEW=swap` before invoking the same driver. The review modes write timestamped JPEG frames and a local HTML viewer. Commits f196b5a8 and ad094499 contain the playback and regression tools.

[Measurement records](measurements.jsonl) include each phase's interval and input distributions, long-task durations, renderer counters, heap, DOM, updates and effect statistics wherever available. Distribution arrays hold sample count, p50, p95 and p99. Zero samples mean the metric was unavailable or no event qualified. Suffix 0 identifies GM and 1 player. In the soak, the preceding digits identify the round. The local delivery also contains the raw interval arrays, GPU samples and CPU profiles with URL paths removed.
