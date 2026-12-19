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

Open: full spell and delivery interactions, persistent focus lifecycle, moving receivers, weather details, two scored calibration rounds and family reviews, monochrome/phone comparisons, motion clips, live editor and two-window workloads, 15-minute endurance, recovery and independent final optimization. Rebuild standard output after changes. Keep traces and captures external.

## Reproduce from develop with Node 24

```sh
npm test -- tests/spell-visuals.test.ts tests/gm-combat-effect.test.ts tests/gm-offense.test.ts tests/gm-presentation.test.ts
node --import tsx scripts/battlefield/spell-matrix.ts --manifest
node --import tsx scripts/battlefield/lab.ts --check --atlas --iceCave
node --import tsx scripts/battlefield/lab.ts --check --dark
node --import tsx scripts/battlefield/lab.ts --check --dense
SPELL_MATRIX=1 SPELL_CAPTURES=1 VAGABOND_E2E_PORT=4199 npm run test:e2e -- tests/e2e/gm-spell-ink.spec.ts tests/e2e/gm-pixi.spec.ts --workers=1 --output=/tmp/vag-review
REPLAY=storm RUNS=1 CYCLES=5 SECONDS_PER_RUN=12 URL=http://127.0.0.1:5240 REPORT=/tmp/vag-plateau.json node --import tsx scripts/battlefield/performance.ts
REPLAY=storm SMOKE=1 CAPTURE=/tmp/vag-storm.png URL=http://127.0.0.1:5240 REPORT=/tmp/vag-storm-smoke.json node --import tsx scripts/battlefield/performance.ts
node scripts/battlefield/highlights.mjs /tmp/vag-review /tmp/vag-storm.png /tmp/vag-storm-smoke.json /tmp/vag-highlights
```

Lab needs the development server on 4390; benchmark needs standard production preview on 5240. Omit RUNS, CYCLES and SECONDS_PER_RUN for three 60s measurements.