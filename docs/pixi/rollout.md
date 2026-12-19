# Living table ledger

Local develop baseline a040957f (1e20e7a6 + 23c46db4 and local grip/flat/hex fixes), Node 24.24.0, PixiJS 8.18.1 WebGL, Chromium on macOS. Standard build, 80 integration tests and eight native browser cases passed before spell changes. The archived live-table-feasibility document concerns networking, not a live GPU benchmark.

Play sheet preparation and GM resolution use separate state. `gm-offense.ts:planStrike` groups confirmed outcomes. `GmWorkspace.tsx` stages the committed receipt, `gm-effect-field.ts` separates field and recipient waves, `gm-combat-effect.ts` projects only authorized IDs and cells. `GmPresentation.tsx` receives the public scene and impacts. League consumes transient `combat-ink.ts` receipts once. `GmCombatEffects.tsx:showImpact` enters the native `Effects` clock. No visual writes to saves or undo history. Prop path: `GmSceneArt.tsx` placement, `scenery.ts` furnishings/aperture, `lighting.ts` field, `plates.ts` depth and masks, `GmMap.tsx` locked button hit tests.

Catalog: `spellVisuals` against `magic.ts`, 60 IDs, Disguise = morph. Nine delivery IDs. 111 focused tests passed. Calibration: burn, zap, raise, ward, portal, frostburn. Scene seed 32 at 54 px/cell requested; visual, timing, privacy, recovery and endurance gates remain open. Do not infer visual review from contract tests.

## Development checkpoint

- League: 136 unique browser case IDs passed across six reports (41 + 21 + 19 + 19 + 18 + 18), not one uninterrupted run. The dungeon doorway keeps the original Grey Ooze crossing and separate negotiation and combat seeds 4190195312 and 3219556835. Confirmed Imbue uses the strike receipt once, including thrown weapons. No preparation burst. The saved empty-cell Glyph command removes an actual overlay on commit; it does not activate player-sheet magic.
- 1,620 calculator inputs, 900 valid combinations and 6,300 projected outcomes. Each of the 60 spells has a rules-backed GM receipt replay on the public board. These are not 900 interactive form tests. Split Missile and Leech loss/recovery have rules tests. Ward and fire traces follow current visible state, not historical hits. Replacing Ward exposed an empty sprite slot during cleanup; named optional sprites fixed the fallback and the 60-receipt replay passed again.
- Rejected oversized fire and floating cold facets after the first attachment pass overlapped labels. Shortened the travel, sharpened the hook and inverted the cold silhouette. Replaced the squared lighthouse cone with a soft texture clipped to exposed cells. The updated cart frame shows a readable wheel and actor, and the first physical click selected the torchbearer. Moving light across spokes is not yet proven. Derive receiver textures without mutating the original art key: emission callbacks otherwise request nonexistent image paths.
- Flight samples air, bridge samples dry deck. Active wakes capped at 128, idle effect pool trimmed to 128. Mobile/desktop viewer controls, public bell and cart passed. Integration checkpoint: 81 tests; quick: 24; lint: 564 modules. Standard build and installed offline reload, public movement, keyboard selection, WebGL recovery, fallback and League resistance/movement/Luck passed before the silent traces change.

- Public Glyph: the anonymous mark must omit spell-only method metadata. Both visibility choices now pass with exact native cell checks, one or zero player bursts, undo, reconnect, redo and reload. League Cure now targets the actual restored ally, and Ward and Enflesh use confirmed IDs. The League spell and hero-feature group passed 96 tests.
- Above 32 Missile darts the renderer uses one mesh with one quad per bolt, up to the 10,000 packet limit. The two-window interruption case passed. Normalized atlas phases produced 720 nonblank frames, 60 unique changing sequences and no edge contact. The native/receipt/browser group passed 10 cases. Reviewed dark and dense seed-32 taverns at 54 px/cell. Dense labels still crowd actors: review in motion.
- WebKit 27.2 alternated between 790 and 798 px GM width even with the canvas hidden. Reserving the vertical track held one rectangle for 60 frames. Flat multi-cell overlays obscured both large actors in WebKit and Chromium. Transparent fills restored the original art with perimeter outlines intact. New multi-cell regression passed separately in both engines. Firefox was not installed. No guide, publisher or lab strings found in 50 shipping chunks.

## Measurements and open checks

M3 Pro, macOS, Chromium 159, ANGLE Metal WebGL2, 1920x1080 DPR 1, about 60 Hz, seed 32. Three early 60s public-only runs: pre-effects Play p95 16.7 ms; intermediate Play and Storm 16.7-16.8 ms. Label layout self samples fell from 361-384 to 13-15, without a demonstrated whole-frame improvement. Earlier Storm showed two additional listeners. Waiting for impact cleanup before measurement gave 224 listeners, 896 nodes and one document throughout five 12s Storm cycles. Post-GC heap rose from 36,243,264 to 37,479,560 bytes. This is not a plateau or endurance proof. Pointer measurement ends at submission, not physical display.

Storm now uses a flooded tavern and heavy rain. Previous Storm measurements used a different fixture. The local comparison page contains 79 real images in 10 scenes, checked at 390 and 1440 px. Fixed-clock samples are replays, not evidence of every spell form. The smoke timing is not a sustained result.

## Live Desk follow-up to 3083933f

Public snapshots carry an opaque scene nonce. Map changes, restore, import, undo and redo invalidate previous effects, travel and marks. Patches require the same nonce and base revision. New public impact stamps also bind the event sequence to the scene. Local-only dispatch uses an independent counter. The health regression observes both canvases throughout undo and redo, then requires a real positive recovery to animate. Public/private saved Glyph history still passes.

The production Missile form bought three dice, assigned one to token 2 and two to token 3, and applied separately reported damage 3 and 4 to leave HP 8 and 7. Both views received the same two stamped events. Original playback lost both native canvases: Pixi reused an existing texture slot but still bound a destroyed animation source. Retiring a pose now invalidates the owning render group. Fixed-clock comparison at 192 and 336 ms: rejected a dart across the caster's eyes and an enlarged dart obscuring the target; the revised arc passes below the face and ends with a short outlined glint. Inspect `split-missile.png` and `split-contact.png` in the browser output. Gas, Frostburn, Ward and Polymorph use real forms; cold pixels are checked in both windows. The profile readback is QA-only.

The live driver uses saved seed-32 taverns, native GM plus a separate Low viewer, public actor and emitter checks, one manual GM dispatch per cycle, repeated keyboard movement of two torch carriers, map swaps and viewer replacement. Re-select Diorama after the GM changes encounters. Renderer stress events are synthetic and counted separately; command-to-public-DOM time includes Playwright and is not pointer-to-display time. The two CDP sessions can share one renderer process: do not sum their heaps.

Four-second live Play profiles on 3083933f showed 66.7 ms frame p95 and 12 GM long tasks during 12 moves. Exact per-lamp visibility reuse (4 MiB, 64 masks per board) reduced that sample to 33.4 ms; 81 comparisons against the uncached raster matched byte for byte. Copying source pixels directly and retaining displaced lighting textures for up to 12 revisions (8 MiB extra) gave 33.4 ms p95 and 50 ms p99 during 18 moves. Short runs do not establish sustained targets.

Intermediate shipping live Storm, before the split-cast fix: 15 x 60 s measured after 10 s warmups, 60 public actors plus one private, 16 lights, 3,659 real moves, 11,055 synthetic events per view, 15 manual public dispatches. Frame p95 33.3 ms, worst p99 50 ms. **Not accepted**: peaks to 133.4 ms, 299 editor long tasks (17 at least 100 ms), 72 viewer long tasks. Post-GC: two documents, 4,222-4,231 nodes, 1,002-1,006 listeners. Heap bytes 73,742,888 / 82,917,160 / 85,172,904 in cycles 1 / 2 / 15. Recheck after further changes. This is not 11,055 production form submissions or a focus-spell lifecycle test.

## Focus and moving light

Checkpoint 934b2d2a contains the scene, pose retirement and visibility changes. At 1d737f55, League projects current focus and Ward from battle state separately from saves. The 390 px offline Life test restores an active cast silently, receives one confirmed revival on map token 5, then restores the finished round silently. Dropped or interrupted focus yields no revival. The first static Life sample lost its center at phone scale. The thicker two-beat trace uses its gold peak at rest. Compare `life-focus.png` and `life-settled.png`. This checks League, not GM field focus.

The snowy cart test initially passed the click while no receiver blend ran. The child layout effect reconciled before the parent registered movement. Sampling trips after layout fixed it. The test now pauses the actual public animation and reads the receiver shader at 25% and 75%, checks disposal at the destination, then clicks the GM actor. Compare `cart-before.png`, `cart-approach.png`, `cart-step.png`, `cart-after.png`. Rejected an all-over opacity drop at 75%: the new opening follows the actor and preserves the wheel. The bounded alpha probe samples authored pixels, not a full pixel intersection. Upright receivers interpolate the two endpoint textures; they do not compute intermediate occlusion along a bent route.

Short live Play after receiver interpolation: editor p95 33.4 ms, p99 83.2 ms, 16 moves. With recent player compositions reused: 33.4 / 66.7 ms, 18 moves; command-to-public-DOM p95 176.52 to 180.31 ms. No sustained performance claim. Inactive player canvases and masks are limited to 24 compositions and 3 MiB of pixel data per board. Re-run after the final cache cap correction.

Open: full spell and delivery interactions, remaining focus lifecycle, multi-step moving receivers, weather details, two scored calibration rounds and family reviews, monochrome/phone comparisons, motion clips, full interactive performance matrix, first-move stalls, recovery and independent final optimization. Rebuild standard output after changes. Keep traces and captures external.

## Reproduce from develop with Node 24

```sh
npm test -- tests/spell-visuals.test.ts tests/gm-combat-effect.test.ts tests/gm-offense.test.ts tests/gm-presentation.test.ts
node --import tsx scripts/battlefield/spell-matrix.ts --manifest
node --import tsx scripts/battlefield/lab.ts --check --atlas --iceCave
node --import tsx scripts/battlefield/lab.ts --check --dark
node --import tsx scripts/battlefield/lab.ts --check --dense
VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-spell-use.spec.ts --workers=1 --output=/tmp/vag-spell-forms
PROFILE=editor REPLAY=live SMOKE=1 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-live-editor.json node --import tsx scripts/battlefield/performance.ts
REPLAY=live-storm RUNS=1 CYCLES=15 SECONDS_PER_RUN=60 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-live-storm-15min.json node --import tsx scripts/battlefield/performance.ts
SPELL_MATRIX=1 SPELL_CAPTURES=1 VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-spell-ink.spec.ts tests/e2e/gm-pixi.spec.ts --workers=1 --output=/tmp/vag-review
REPLAY=storm RUNS=1 CYCLES=5 SECONDS_PER_RUN=12 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-plateau.json node --import tsx scripts/battlefield/performance.ts
REPLAY=storm SMOKE=1 CAPTURE=/tmp/vag-storm.png URL=http://127.0.0.1:5240 REPORT=/tmp/vag-storm-smoke.json node --import tsx scripts/battlefield/performance.ts
node scripts/battlefield/highlights.mjs /tmp/vag-review /tmp/vag-storm.png /tmp/vag-storm-smoke.json /tmp/vag-highlights
```

Lab needs the development server on 4390; benchmark needs standard production preview on 5240. Omit RUNS, CYCLES and SECONDS_PER_RUN for three 60s measurements.

## Viewer controls and recovery

Local quality, motion, contrast and flash choices use tab storage keyed by route. Reloading the player retained Low with GM on Auto. All nine Sugarfall cues arrived exactly once in each window, in order, without a gameplay save change. The 530 ms Low comparison showed faint debris, tremor, wings and embers; the revision strengthened their silhouettes and placed smoke at visible light sources rather than the ground reflection. Embers also handle scenes with no hearths.

Installed League: 136 distinct passing IDs across six reports (50 + 22 + 22 + 21 + 19 + 2), not an uninterrupted run. The first 50 predate the viewer preference changes. Two initial recovery failures scoped the page-level toast to main. Both 390 and 1440 passed with the shared worker/controller helper, scope check and actual offline reload. Integration passed 81 tests. The review page decoded all 100 images in 20 scenes at both widths; these include earlier calibration and Storm captures, not a new performance acceptance run.

```sh
VAGABOND_TEST_OFFLINE_LEAGUE=1 VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/ruinous-league-party.spec.ts --workers=1
node scripts/battlefield/highlights.mjs /tmp/vag-review /tmp/vag-storm.png /tmp/vag-storm-smoke.json /tmp/vag-highlights-updated /tmp/vag-cache-retain /tmp/vag-life-peak /tmp/vag-cues-anchors
```

## After 2ce031ee: surface and playback checks

- A fixed single-route sample grid did not reduce film churn (13 builds in 18 moves versus 10 in 16); discarded. Tracing showed mostly new optical positions. Ambient and uniform-material shortcuts matched the original SHA-256 across 108 complete 24x16 extended films (dark/lit/dim, wood/snow/water, twelve torch positions): `b7bff1d842e50712ccddfc03bb4c8e7a641d4abd333ada4185928eba1a0ad161`. The single diagnostic loop fell from 1083 to 629 ms. A 2 MiB normalized furniture pixel cache excludes dynamic apertures.
- `POINTER=1` records trusted moves in each window. Match the first submission ending after handler receipt, then subtract the original event timestamp. Earlier timestamp-only matching was invalid. This includes queueing, not physical presentation or proof of a drag response. Reports include actual slowest intervals and film deltas. Shipping live Play, seed 32, one 12 s sample per build, milliseconds:

| Build | GM frame p95/p99 | Player frame p95/p99 | GM/player pointer p95 | Moves |
| --- | --- | --- | --- | --- |
| 2ce031ee | 33.3/66.7 | 16.8/66.7 | 50.1/45.0 | 54 |
| Floor | 33.3/66.7 | 16.8/66.7 | 50.7/45.5 | 55 |
| Floor + furniture | 33.3/50.0 | 16.8/66.6 | 47.3/43.4 | 54 |

Desktop targets remain unmet. These samples predate the later weather changes. Investigate recurring stalls and the earlier isolated 417 ms player task. Resume on the normal build served on 5240:

```sh
POINTER=1 PROFILE=editor REPLAY=live RUNS=1 SECONDS_PER_RUN=12 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-next-profile.json node --import tsx scripts/battlefield/performance.ts
```

- Actual torch routes in both windows checked at 25% and 75%. GM mouse selection succeeded on the first click before either clock resumed. Static marks include all supported League foci and survive FX Off. Phone Life Auto/Off captures and saved battles matched, without replay on reload. All 136 installed League cases passed uninterrupted. All 14 native GM cases passed with `SPELL_MATRIX=1 SPELL_CAPTURES=1` before the final shelter and foam changes.
- All nine cues use the scene nonce, event sequence and send time. A receiver skips expired cues at 1100 ms and starts live ones at elapsed time. Snow, quiet and Sugarfall have optional cosmetic buildup. Reject the detached finial dash and dotted roof outline: require opaque support and inset the patch. Up to 256 candidates, 192 patches (48 Low or high contrast). Only the preference persists. On the generated lighthouse each climate grew from 0 to 61 patches in a fixed-step browser check, held on pause, hid under shelter and cleared on reset. Use actual footprint cells, not projected sprite rows. Mechanical snow alone produced none. Preview removal returned identical pixels.
- The repeated cyan arches survived removal of all Pixi layers. The semantic water button painted a scaled CSS gradient. Remove the redundant background only on paved water in ready native dioramas. Keep the semantic attributes, inspection and legend. Compare `/tmp/vag-shore-semantic.png`, `/tmp/vag-coast-flow` (rejected vertical ticks) and `/tmp/vag-coast-crest` (curved foam). Banks use the same top material as actor contact, including dry bridges. Current accents stay below the grid, actors and light field. Focused weather and crossing cases passed, including 390 and 1440 widths, and the final crest passed the crossing rerun.
- 24 quick, 161 focused and 81 integration tests passed. Dedicated and normal builds succeeded with size warnings. No known QA hooks in 50 shipping chunks. Installed GM/League recovery, deliberate WebGL fallback and restored WebGL passed. Formal visual scoring, sustained performance, active-instance coverage and independent optimization remain open.

## After 8eda87d5: moving light and live input

The preceding furniture, focus and coastal changes are d8801ba0, 06e498da and 8eda87d5. The two-hand regression incorrectly fixed the lead hand. Check the stationary rear wrist and original rotated socket span within half-pixel snapping distance; no artwork or grip changes. The combined Marionette and native group passed 37 cases. Discarded a walk cache (233 vs 232 drawImage samples, pointer p95 45.1 vs 47.5 ms). Cached viewport geometry reduced layout samples from 165 to 31 without reducing overall input latency. Disabling Pixi hit traversal on the noninteractive canvas removed 37 samples; DOM selection still passed.

One worker per smooth board computes the existing floor film. First render and unavailable workers use the same renderer synchronously. Placement and receiver clocks do not wait on the film. The cart test holds a real viewer response at 25% and releases it before 75%. Directional beam, torch removal, overlap, apertures, cold light, raised ground and pits matched the synchronous reference byte for byte in 72 cases each for source and compiled worker. Worker-only pruning reduced 738.73 to 81.60 kB. A global asset cached outside the installed scope failed offline; emit the same module under both installation paths. The disconnected GM and reloaded viewer both returned new pixels on movement. Installed recovery and deliberate WebGL fallback passed.

Shipping seed 32 on the same M3 Pro, Chromium 159, 1920x1080 DPR 1, GM Auto, viewer Low. Short 12 s Play sample from 8eda87d5 to initial worker: frame p99 GM/player 66.6/66.7 to 33.4/16.8 ms, public DOM p95 149.24 to 73.37 ms. After separating placement, before queue and scope refinements: three 60 s runs each after 10 s warmup. Median/worst across runs in ms:

| Replay | Window | Frame p95 | Frame p99 | Pointer p95 | Public DOM p95 |
| --- | --- | --- | --- | --- | --- |
| Play | GM | 16.8/16.8 | 16.8/16.8 | 37.8/38.1 | 59.32/59.85 |
| Play | Player | 16.8/16.8 | 16.8/16.8 | 37.9/38.2 | |
| Storm | GM | 33.3/33.3 | 33.4/33.4 | 47.6/47.8 | 87.94/88.87 |
| Storm | Player | 33.2/33.3 | 33.4/33.4 | 47.3/48.1 | |

Play missed the 33 ms pointer target. These are mouse movements to next submission, not drag or physical display. One 12 s split sample showed player delivery p95 38.5 ms and handler to submission p95 0.9 ms; GM 29.3 and 30.7 ms. Percentiles are not additive. Reports: `/tmp/vag-worker-{play,storm}-3x60.json`.

Current queue: one active job plus only the latest requested samples. Reset cancels work and hides the previous film. Forty rapid edits with a held reply left two jobs for a single-frame request. Constructor failure, runtime error, timeout and replacement including late reply matched final synchronous canvas bytes. Quick 24, focused 161 and integration 81 passed. Both builds passed with size warnings. No known hooks in 53 shipping JS files including scoped workers.

Current Storm endurance (`/tmp/vag-worker-storm-endurance.json`): 15 measured minutes, 3,861 keyboard moves, 11,055 synthetic casts per view and 15 manual confirmations. Frame p99 33.4 ms both, pointer p95 45.4-47.7 ms, zero unmatched pointers. Two GM and one viewer interval at 99.9-100 ms with no film or upload delta. 14 GM long tasks (max 87 ms), none on viewer. Thirty worker targets sampled after GC: heap 715,092-720,876 bytes, backing 4,159,262-4,274,718 bytes. At most one after closing viewer, none after closing context. GM documents 2, nodes 4,219-4,245, listeners 1,006-1,010. Page heap rose from 83,809,252 at cycle 2 to 86,651,040 at cycle 15. No plateau claim. Investigate first moves and retained page state. Real drag/aim/zoom, focus churn, full visual scoring, instance lifecycle and independent optimization remain open.

```sh
npm run build
LIGHT_WORKER=$(find apps/web/dist/mesa-local/assets -name 'light-film.worker-*.js' -print -quit) VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-pixi.spec.ts --workers=1 --output=/tmp/vag-worker-check
WORKER_MEMORY=1 POINTER=1 REPLAY=live-storm RUNS=1 CYCLES=15 SECONDS_PER_RUN=60 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-worker-storm-endurance.json node --import tsx scripts/battlefield/performance.ts
```

## After 9e62468e: crossing the wheel

Seed 32 snowyLight, eastbound hero 44, left torch, cart (10,9), Sugarfall 80 and wind 52. Keep the approach (9,8) to (10,8) separate from the crossing (11,8) to (12,8). Both use keyboard travel, a held first worker response, real paused movement clocks and a physical first click at 75%. The crossing checks receiver weights and both captions at 25%, 50% and 75%. Normal paving markers 25 and 26 had painted a blue rectangle over the GM road. Hide only the redundant backgrounds on ready native dioramas.

The 94 by 81 cart's opaque #10152f gaps are recolored during furniture normalization. Matching the normalized pixels against the source pigment did nothing; filling the entire original gap made the wheel look solid. Sample three transmitted colors from nearby carried lights behind the cart, weight upper and side edges of the original recesses and keep cutaway alpha. The upright interpolation is still between endpoints. Beam crystals, their glow and gold reflections now sort above the beam but below figures. Compare `/tmp/vag-cart-final-player.png` with `/tmp/vag-depth-player.png`: the 75% eye is clear with background glints intact. `/tmp/vag-caption-both-gm.png` shows the uncovered wheel. No artwork changes.

Quick 25, focused 166, integration 82. Native matrix 17 and installed League 136 passed with the worker and new depth before the final GM caption adjustment. Rechecked the paired crossing, integration and shipping offline recovery after that adjustment. Both build modes passed with size warnings; 53 shipping JS files had no known QA hooks. Gallery `/tmp/vag-highlights-current/index.html`: 21 scenes, 106 decoded images at 390 and 1440. Public Storm smoke is not a sustained two-window benchmark. Remaining gates include visual scoring, actual interactions, lifecycle checks and the performance gaps above.

```sh
SPELL_MATRIX=1 SPELL_CAPTURES=1 VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-spell-ink.spec.ts tests/e2e/gm-pixi.spec.ts tests/e2e/gm-spell-use.spec.ts --workers=1 --output=/tmp/vag-worker-native-full
VAGABOND_TEST_OFFLINE_LEAGUE=1 VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/ruinous-league-party.spec.ts --workers=1 --output=/tmp/vag-league-worker-final
REPLAY=storm SMOKE=1 CAPTURE=/tmp/vag-storm-current.png URL=http://127.0.0.1:5240 REPORT=/tmp/vag-storm-current.json node --import tsx scripts/battlefield/performance.ts
node scripts/battlefield/highlights.mjs /tmp/vag-worker-native-full /tmp/vag-storm-current.png /tmp/vag-storm-current.json /tmp/vag-highlights-current /tmp/vag-league-worker-final
```

## After 7e25813c: release and recovery

At 1320 by 900 the braced spear and hammer were cropped at the bottom of a one-handed slash. Reuse the fitted Great axe motion and the leading painted spear column. No changed handles or anatomy. See `/tmp/vag-native-gesture-b`, `/tmp/vag-native-gesture-f` and `/tmp/vag-spear-gesture.png`. Attack traces use the displayed phases, pressure follows the spearhead, and flight streaks end behind the projectile. Shield contacts use the recipient grip. Instant Imbue had skipped the tip flare because release and contact shared a timestamp. It now pulses once on release, separately from confirmed recipient effects.

The initial mirrored study changed only facing on an already projected scene; the images were identical. Project both directions first and require distinct rest frames. Native test checks four warm tip regions at 128 ms, exact resting pixels after 14 simultaneous gestures per facing, block ownership and reduced motion. Legacy DOM assertions run explicitly on legacy. Independent Pixi marks with FX off: counts 4,2,1,0,1,0 through removal, death, reconstruction and reset. Concealed-only Portal produced identical public pixels; a visible control changed them. These are renderer and projection checks, not new gameplay mechanics. Integration 82 and combined browser group 55 passed.

```sh
VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-gestures.spec.ts tests/e2e/marionette.spec.ts tests/e2e/gm-pixi.spec.ts tests/e2e/gm-spell-ink.spec.ts tests/e2e/gm-spell-use.spec.ts --workers=1 --output=/tmp/vag-combat-parity
```

## After 0f9d072c: spell calibration

Chromium, seed 32, 54 px per cell. `/tmp/vag-calibration-{a,b,c}`: iceCave at dusk, woodlandCamp, sailingShip, normal, dense and dark tavern. Identical metadata, 216 public captures per treatment at 304, 352, 400, 464, 528 and 624 ms. These are remote contact replays, not gameplay receipts. A covered faces with Raise and both flames. B lowered Raise and moved Ward too far out on the wide target. C fitted the marks to height and span, filled the skull and separated the shield panels. Its broad Zap hid the small figure. Retain the narrower incoming-side discharge, short seeded forks and one mirrored caster aperture per eligible Portal receipt. `/tmp/vag-motion-d/iceCave.mp4` has 192 actual frames at 32 ms, before adding the forks; `/tmp/vag-forks` includes the revised discharge, lower Aqua and distinct Rust and Enflesh. Both gates are visible at 416 ms and gone by 544 ms.

Subjective group scores out of 5, in recognition/readability/attachment/timing/input order. Unmeasured categories are not filled in. A 3/3/3/-/-, B 3/4/3/-/-, C 4/3/4/-/-. Current desktop sample 4/4/4/4/3 (77/100 with weights 25/25/20/15/15). The legible jaw, inverted needles and synchronized gate recovery help, but the measured input miss keeps this below approval. This is not a per-spell acceptance score.

`/tmp/vag-families-{before,after}/review.png`: nine groups of six remaining IDs, 324 samples each. Gold harmonics vs stitches; lower fog vs side gas; diagonal erasure vs divided shimmer; tipped suspension vs levitation; closing lid vs brow beats; bunched ticks vs rays; speech vs compressed waves; filled anvil vs pitted metal; foot-level sprouting and tracks. Aqua originally crossed the eyes. The revised crest sits below them. At 390x844, 19.22 px/cell, grayscale nearest sampling lost thin lines. Rechecked Guide/Hold, Sleep/Apoplex, Confuse/Tempo, Babble/Speak, Truth/Mute, Dispel/Mirage, Hymn/Adhere, Mend/Forge, Rust/Enflesh, Animate/Levitate and Burn/Frostburn. Compare `/tmp/vag-phone-comparison.png` and `/tmp/vag-phone-final/contact.png`. Compact strokes lifted Speak from 8 to 32 pixels with a grayscale difference above 48 between 400 and 624 ms. Sleep remains faint. Both atlas sizes: 720 frames, 60 distinct sequences, none blank, static or touching an edge.

Shipping world-CF_VHxXg, same live Play fixture and hardware as above, `/tmp/vag-ink-play-3x60.json`: median/worst GM 59.5/59.5 fps, player 59.8/59.8. Both frame p99 16.8 ms all runs. GM/player pointer p95 median 37.4/37.6 ms, worst 37.8/37.7. No unmatched inputs. Player delivery alone 37.0-37.3 ms, handler to submission 0.8 ms. GM one long task per run at 12.3 s (66-70 ms), none in player. Public DOM median/worst p95 58.24/59.44 ms. This is pointer movement, not drag-to-paint. Native exhaustive group 24 passed, installed League 136 passed. Fixed-clock cancellation waits for the actual browser preference event. Full lifecycle, interaction workloads and final performance acceptance remain open.

```sh
STUDY_DIR=/tmp/vag-current node --import tsx scripts/battlefield/lab.ts --check --iceCave --clip --atlas
STUDY_DIR=/tmp/vag-small STUDY_SPELLS=sleep,apoplex,babble,speak,animate,levitate node --import tsx scripts/battlefield/lab.ts --check --iceCave --phone --mono --atlas
SPELL_MATRIX=1 SPELL_CAPTURES=1 VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-spell-ink.spec.ts tests/e2e/gm-pixi.spec.ts tests/e2e/gm-spell-use.spec.ts tests/e2e/gm-gestures.spec.ts --workers=1 --output=/tmp/vag-calibration-verified
POINTER=1 REPLAY=live RUNS=3 SECONDS_PER_RUN=60 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-current-play.json node --import tsx scripts/battlefield/performance.ts
```

## After 37aa41f8: GM controls and native boundaries

Same live Play workload, three 60 s runs. React mutation traversal in `/tmp/vag-ink-first.json.1.0.cpuprofile` led to a first-move DOM probe. Reusing unchanged label and presentation fields removed 54 closed-panel input attribute writes per move. Candidate world-DZ7BRtcn (before the Aura change), `/tmp/vag-controls-play.json`: public DOM p95 median/worst 54.78/59.30 ms versus 58.24/59.44. Frame p99 16.8 ms both windows. GM/player hover-to-submission p95 median 37.2/37.2 ms, worst 37.5/37.3. First GM movement still cost a 50-71 ms task. No pointer pass; measure held interactions separately.

Native tests now check actual coordinates, threats, confirmed attack 1/10/damage, public highlights, actor membership and a background pixel patch through hide/restore. Restored dashed Aura: 360-angle rendered rim coverage between 35% and 82%, solid Sphere above 90%. Radius changes, incomplete/private areas, saved Cube count and reconnect verified. Combined Playwright 39 passed. Integration 82 passed, typecheck and 566-module boundary scan clean.

```sh
VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-presentation.spec.ts tests/e2e/gm-map-tools.spec.ts tests/e2e/gm-tactical-assistance.spec.ts --workers=1 --output=/tmp/vag-native-controls-final
```