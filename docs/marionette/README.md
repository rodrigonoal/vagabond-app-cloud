# Marionette development ledger

Work stays on develop. Production remains at ae53d4e1. The QA boundary is c05518e6, built from 5fdae710. No Marionette work is authorized for promotion. The supplied rebuild brief has SHA-256 1e00afddde7ace3043495fa116fad70824d0be07864ccfe4255c196545265479.

## Baseline and release

Last integrated product baseline 5fdae710, Node 24.23.0, Three.js r187. The native battlefield uses existing artwork. The sheet, editor, gameplay controls and accessibility layer still use React, DOM and canvas. A diagnostic DOM board also handles WebGL failure. The former PixiJS dependency and renderer are gone.

- `npm run test:integration` passed 82 tests in 13 files, including lint and type checking.
- Chromium exercised gm-three, gm-gestures, gm-gesture-width and gm-map-tools. The final movement rerun checked both carrier and light while delaying the worker. Low quality disabled optional point shadows in those two snow scenarios.
- `npm run release:preview` passed 25 quick tests, 7 Chromium cases and both builds. `node scripts/verify-deployment.mjs https://vagabond-app-cloud-git-qa-noal3.vercel.app 1.2.0 Cleric Preview` passed. Both windows drew WebGL2 on the QA alias. Its offline manifest had one world-DfC4FOal.js. It matched local world-j4OPQygk.js after normalizing dependency hashes. Build warnings for chunks above 500 kB remain.

## Inventory

[Catalog](catalog.json) revision 418ea4cc2f506a86973c37b4c542ca6396eed40dbb100238e57ac4eba5587355 records the IDs and defaults. Use Node 24 at repository root.

```sh
node --import tsx scripts/marionette/catalog.mjs
node scripts/marionette/archive.mjs
```

The first command compares the checkout to the inventory. The second reproduces the original unarmed frames using the baseline compositor. Use the baseline checkout for this check once art changes. The explicit --write option replaces the corresponding snapshot. [Originals](originals/index.json) contain 1,934 captured frames across 44 sheets, west then east, varying one option per row at native scale. Headwear, details, beards, horns, ears, tails and flight are included where available. Rows can repeat the default. These are comparison controls, not approvals or an exhaustive palette or gear matrix.

| Rebuild scope | Catalog | Defined | Bound | Executed in game | Visually accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Playable body variants | 44 | 0 | 0 | 0 | 0 |
| Outfit slots | 401 | 0 | 0 | 0 | 0 |
| Hair slots | 276 | 0 | 0 | 0 | 0 |
| Beard choices including none | 74 | 0 | 0 | 0 | 0 |
| Detail choices | 182 | 0 | 0 | 0 | 0 |
| Equipment roles and grips | 214 | 0 | 0 | 0 | 0 |
| Spells | 60 | 0 | 0 | 0 | 0 |
| Existing motion clip names | 15 | 0 | 0 | 0 | 0 |

All IDs are pending unless an evidence entry explicitly advances them. Candidate profiles and legacy behavior earn no rebuild credit. The item registry contains 572 IDs. The 214 rows represent item, role and grip candidates, including conditional Cardistry, armor and thrown alchemy. Reconcile runtime choices, custom items, unarmed and class attacks before claiming completion. The 76 druid beast variants are compatibility cases. Enemy conversion is outside this milestone.

- All 22 ancestry IDs appear in both gender catalogs, including homebrew ratman (Ratazana). No distinct ramen record. The profile proposals and questions per body are in proportions.ts. Seven presets, wing and centaur graphs, and two fluid responses need comparison.
- All 60 supplied spell directions match active English names. Disguise is morph (Disfarce, Alterar Aparência, Morph). Existing spellVisuals cover the IDs. The direction sheet is design input only. Nine delivery IDs, seven impact outcomes, 13 gestures, 17 statuses, seven skies, 23 climates and nine cues still need contract and capture coverage. Persistent zones, highlights, material responses and hidden-state suppression remain separate work.
- The appearance registry in packages/domain/src/appearance.ts drives characterSprite and heldProp in sprite.ts. The art atlas, fitting and registration feed art/miniature.ts and marionette/player.ts. The current playerRig caches skins and mounts, then paints a canvas through composeHero in art/Sprite.tsx. The sheet, editor and battlefield share this path. Preserve uploads, civilian and child variants and creature fallback.
- The Vite entries are index, mesa-local and liga-ruinosa. marionette.html is a developer workshop outside those inputs. World3D owns an orthographic camera, WebGL renderer, visibility, invalidation and context recovery per board. Composition3D binds plates and batched FX. Textures, terrain, lights and atmosphere are destroyed with the board. GM picking remains on DOM markers. The independent public window receives a projected scene. Keep existing mobile quality, reduced motion and failure handling.

## Two-window baseline

GmWorkspace confirms a strike via planStrike in gm-offense.ts. It stages effects for the committed table only. GmPresentation filters the public event using projectImpact, stamps sequence and revision, and calls showImpact locally. The player validates acceptsImpact before drawing. GmCombatEffects dispatches battlefield-impact to World3D. Effects invokes Actors.animate and applies the spell frames and residues. No editor or replay code should bypass this boundary.

```sh
npx playwright test tests/e2e/gm-gesture-width.spec.ts tests/e2e/gm-spell-use.spec.ts --grep "casts on a map cell|3d two-handed Orc" --workers=1 --timeout=150000
```

Both orc hammer facings passed. [GM](evidence/east-gm-action.png) and [player](evidence/east-player-action.png) show the same confirmed attack. Gas placed and dispersed. Frostburn set persistent state and increased cold pixels by more than 16 in both windows. The initial 3 s readback timed out. A slower diagnostic clock and 15 s readback passed. [GM](evidence/blue.png) and [player](evidence/blue-player.png) are baseline captures.

## Skeleton checkpoint

The inventory landed in bbf72e8b. [Posing room and guide workflow](posing.md) describes the development-only prototype. The counts above concern finished in-game replacements. There are seven candidate biped definitions, a wing graph, a four-contact centaur graph and two projected fluid controls. The 25 human controls register at the recorded pixels. The first skeleton revision b03c4275 passed the Node 24 measurement command. Flight is wing-only. Calibration and acceptance are still open.

The motion checkpoint c1da578e passed the validation command. It exercises 20 preview actions including bow, staff, dual axes, shield, brawl, restrained, stop, turn and reach. [Motion capture](evidence/controls.webm) shows 11 controls at the same scale. The guide pack has 95 samples across 13 profiles and graph combinations. 90,670 projections of three parts reimported with maximum witness drift below 0.00001 px. The standalone Vitest run passed 282 proxy and 378 previous Marionette cases. The earlier baseline lost the optional anchorPrimary behavior requested by 22 existing tests. The option was restored for explicit callers only. The posing and workshop Chromium run passed five scenarios including desktop and 390 px checks.

Checkpoint 16179f9e adds 17 optional construction volumes, flexion in the strike, a staff ground socket, a human mask comparison and a test-only overlay in two windows. The new body suite has 304 tests. The posing room and old workshop passed six browser scenarios, plus the separate [GM](evidence/gm-scale.png) and [player](evidence/player-scale.png) projection case. The [human comparison](comparisons/human/README.md) retains the candidate shoulder spans after a blind review. The higher neutral guard is a saved experiment. The second review confirmed height and support in both windows and found the staff gem clipping the skull. The staff now clears the head on all eleven tested skeletons. The b4a72839 study was followed by an isolated scarf mask review, correction of the rear elbow and a constant-length bow study. All are documented in the human comparison. This stage exercises 315 body cases and 378 previous Marionette cases. Separate family studies and world integration remain open. The human comparison scripts require an active local Vite server. The editor uses a diagnostic orthographic stage. After ae3cb717 the [development lineup](posing.md#camera-comparison) also runs on the actual world camera and lighting, alongside the normal token. The playable skin adapter, animation events and shared effects still need integration. The rig and skin contract remains provisional.

## Family and playback checkpoints

World checkpoint 4de7bee4 passed the measurement command. The ten additional scenarios in `tests/e2e/gm-three.spec.ts` passed across two runs. Camera recovery and the captive swing required a second run with longer loading limits and a slower diagnostic motion clock. Neither adjustment changes gameplay.

The [elf study](comparisons/elf/README.md) keeps two fitted bodies separate from the shared profiles. The [video](comparisons/elf/sequence.webm) shows 7.5 seconds per facing. The approach now keeps the stand in place, the wrist targets release when the attack begins and the supports change one at a time. The review found no remaining jump in this sequence. The skull estimates, hairstyle offsets and overlap under clothing still need actual illustrated bindings. The [pose guide](posing.md) describes the two fitted templates and project import. The fixed camera check compares [GM](evidence/gm-sequence.png) and [player](evidence/player-sequence.png) and tests the planted shoe in both directions. The original sprites remain active throughout the game.

Node 24 `npm run measure:marionette` passed with 708 Marionette tests, eight Chromium scenarios, 82 integration tests, type checking and the normal build. The 15 guides now have 109 samples. Reimport exercised 110,068 proxy projections with maximum drift below 0.00001 px. This elf checkpoint landed in b237db22.

The [body study index](studies.md) links all 44 body IDs to their controls and guide ratios. At the dwarf checkpoint six bodies had width comparisons and four had additional fitted guides. The [dwarf study](comparisons/dwarf/README.md) keeps the female span at 31 px. The male axe now uses a single 15 px grip spacing through the clip. Source masks show a potential conflict between the forked beard and the support hand. The human hidden sleeve and painted bindings remain open. No fitted project has been promoted into the playable catalog.

The dwarf checkpoint passed 720 Marionette tests, nine Chromium cases, lint, type checking and 82 integration tests on Node 24. The 17 guides have 123 samples. The 124,708 attachment projections stayed within 0.00001 px at their registration witnesses. The browser test opens Attachment volumes before enabling the beard. Earlier it waited for the hidden checkbox. Repeat the three family comparisons with Vite running using the commands in each review. The previous elf-only script is now `node scripts/marionette/family-fit.mjs elf`.

Regenerate the index with `node scripts/marionette/studies.mjs --write` after adding comparison evidence and rebuilding guides. The measurement command checks the index against the frozen catalog and fitted projects.

## Orc and six-body rehearsal

The [orc review](comparisons/orc/README.md) includes the old equipped arm loss, two independent measurements, the failed boot overlaps and the replacement [sequence](comparisons/orc/sequence.webm). The male span is 40.30 px and the female span is 37.82. The glove and boot no longer intersect at the three reviewed instants in either facing. The smaller male clearance over the full motion still warrants a painted review. The hand spacing on a broad two-handed grip is 16 px. The shared approach now flexes the elbows for short reach and keeps the rack clear of both the base and calibrated guard. The dwarf, human and elf comparison boards and dependent films were regenerated. Use 64666d41 for the prior controls.

The [study index](studies.md) has eight width comparisons, six additional fitted guides and 44 body IDs. The editor offers all six fits without an import. Its Cast view and the local [table study](posing.md) stage a human, elf, orc, dwarf, harpy and centaur on a common floor. Compare [west in the GM window](evidence/gm-cast-west.png) with [east in the player window](evidence/player-cast-east.png). The original actor remains visible. The tests cover the extra slots, restoring an edited orc, a narrow viewport and independent activation in both windows. The test scene is provisional. At this checkpoint the harpy feathers followed the wrist into the sword and the centaur still needed a dedicated foreleg brace. The short slender studies and remaining family comparisons are also open.

The orc checkpoint on Node 24 passed 736 Marionette tests, ten Chromium scenarios, lint, type checking and 82 integration tests. The production build and studio exclusion check passed with the existing chunk size warning. The 19 guides contain 137 samples. The 139,348 proxy anchor projections stayed within 0.00001 px. Repeated the four family comparisons, all three calibrated fits, the human and dwarf contact checks, human fit and the orc equipment overlays against the stored files with Vite running.

## Folded wings and flight

The [harpy review](comparisons/harpy/README.md) records two rounds of width trials, source anchors, the four equipment comparisons and the [21 second rehearsal](comparisons/harpy/sequence.webm). The two wing variants share a 22 px shoulder span. A concealed joint now carries the length used when each wing opens. The hand and primaries share the wrist. The leading fan retracts before braking beside the rack, keeping the other wing visible. The claws close to a spacing of 19 px in flight and reopen to 26 px on landing. Both recover at the original targets. The review accepted the unpainted controls in both directions. Feather separation on the glide and the abrupt reappearance of the grip still need an illustrated check.

The [index](studies.md) has ten width comparisons, eight fitted projects and 21 guides with 169 samples. The Cast view uses the fitted female harpy. Use commit 54820659 to compare the prior lineup. The full glove diameter now determines the minimum two-handed spacing for every profile. The 12 px grip on the earlier shared body allowed a 1.05 px overlap. The new shared grip is 14 px. The broad orc stays at 16 px and the fitted male dwarf stays at 15 px. All these are development studies. The playable skin and effects counts remain unchanged.

The Node 24 wing checkpoint passed 742 Marionette tests, 11 Chromium scenarios, lint, type checking and 82 integration tests. The normal build passed the production exclusion checks and still reports large chunks. The 154,256 attachment projections stayed within 0.00001 px at their registration witnesses. The five stored family comparisons, all four family fits, the human and dwarf contact checks, human fit and the orc and harpy equipment checks also passed against Vite.

## Centaur and first six-body scene

The [centaur review](comparisons/centaur/README.md) separates the lifted trot in the original vest from the four planted hooves used at the stand. The chest and arms share the existing upper body. The revised back spans 27 px. The fore carpus and the hind stifle and hock bend in different directions. The withers lower before extension and the sword clears the stand on recovery. The independent visual review accepted the mannequin in both directions. The closest front hooves and the staff still need rechecking under painted outlines.

The [two-window recording](evidence/formation.webm) compares the GM and presentation from the actual local Three.js board. The hero at the left is the existing game sprite. The six mannequins use the same normalized sequence in each window. See [posing room instructions](posing.md) to pause, isolate, display joints and inspect attachment axes. This capture seeks individual frames. It does not measure live frame rate or cloud synchronization. At c4b5d2a4 the [study index](studies.md) had 12 body IDs with width comparisons and 10 fitted projects. The 23 guides had 189 sample poses.

The centaur checkpoint on Node 24 passed 748 Marionette tests, 12 Chromium scenarios, lint, type checking and 82 integration tests. The normal production build passed the studio and Pixi exclusion check with the existing chunk size warning. The 168,896 proxy anchor projections stayed within 0.00001 px of their witnesses. The six family comparisons and the five calibrated fits reproduced against the running server, including the human and dwarf contact boards and the orc, harpy and centaur equipment boards. Both local routes returned HTTP 200. The GM canvas was ready in WebGL2 and the six-body study at phase 0.76 had no constraint warning.

## Halfling and sword clearance

At c4b5d2a4 six families had comparison boards. The [halfling study](comparisons/halfling/README.md) adds the seventh. Of 44 body IDs, 14 have comparisons and 12 have separate fitted guides. Human uses the standard reference. The 25 guides contain 203 sample poses. None of these counts represents finished skins. The feminine and masculine halfling both retain short-slender, with independently measured contacts and different shoulder spans and foot sizes.

The earlier check at the base of the blade could miss the palm touching the stand. The new test samples the projected glove over the width of the stand in both sword and shield actions at phases 0.660 through 0.840. The smallest measured gap was 3.17 px on the masculine centaur. The halfling minima were 4.82 px feminine and 4.67 px masculine. The elbow also clears the glove by at least 4 px in the walk and stop tests on the six fitted dwarf, orc and halfling bodies. The male halfling boot still comes within 0.84 px of the glove in the reel. Recheck under painted outlines.

Use Node 24 and a running studio to reproduce the seven comparisons, registered fits, contact and equipment boards with `node scripts/marionette/verify-families.mjs`. Pass a family name for a focused check. The shared motion change required regenerating existing sequences, the studio controls and the GM and player movie. Earlier excerpts are historical. See c4b5d2a4 for the complete previous sequences. The two updated recordings of the halflings and the scene each decoded at four distinct sample times over 15 seconds.

The Node 24 halfling checkpoint passed `npm run measure:marionette` with 799 Marionette tests, 13 Chromium scenarios, lint, type checking, 82 integration tests and a normal production build. All seven family comparisons reproduced with the studio running. The 183,536 projected proxy anchors stayed within 0.00001 px of their witnesses. The development entry and Pixi runtime were absent from the build. The existing chunk warning above 500 kB remains.

## Goblin and asymmetric ear registration

At f3f9c10b the halfling work was complete for the mannequin. The [goblin study](comparisons/goblin/README.md) brings the [index](studies.md) to 16 of 44 body IDs with comparisons, 14 separate fits, 27 guides and 217 sample poses. It adds two independent ear axes from the isolated heads. The construction SVG, sampled JSON, motion reel, equipment boards and posing room use the same normalized positions. The editor keeps old files compatible and rejects malformed attachments. The alternate female project preserves the source with the raised boot. The default combat stance plants both feet.

Three corrections followed inspection of the first pass. The staff grip now keeps its gem above the measured ear envelope. The male palm overlapped the rear boot on departure because a 0.75 px transfer had the same lift as a full stride. Lift now scales down with travel below two pixels. The female stance had to plant the far boot before pickup. The [original](comparisons/goblin/before-sequence.webm) and [revised](comparisons/goblin/sequence.webm) recordings preserve the difference. Earlier family excerpts refer to their respective checkpoints. The six other fitted family recordings and the [formation](evidence/formation.webm) were regenerated for the changed transfer. The latter and the goblin study each decoded at four distinct samples over 15 seconds.

The Node 24 goblin checkpoint passed `npm run measure:marionette` with 821 Marionette tests, 14 Chromium scenarios, lint, type checking, 82 integration tests and a normal production build. All eight families reproduced via `node scripts/marionette/verify-families.mjs` with Vite running. The 198,176 proxy projections stayed within 0.00001 px. The production exclusion check passed. The existing chunk warning above 500 kB remains.

## Kobold and archived overlays

At e4455278 eight families had comparisons. The [kobold study](comparisons/kobold/README.md) adds the ninth. The [index](studies.md) has 18 of 44 IDs with comparisons, 16 fitted projects and 29 guides with 231 sample poses. The studio now lets the reviewer choose any of the 44 archived references in either direction. The wide sheets retain their native 120 px width. The [female kobold overlay](evidence/kobold-underlay.png) compares the original outfit with the fitted mannequin. The isolated head measurements are recorded separately.

Skull and chin projection, the snout and four tail links are independent of the shoulder span. The female source stance retains the lifted boot while the guard plants it. The male hip trial restored the rear contact during a strike. A lower bow grip caused a boot collision. A short bow fixed the snout clearance but still reached the boot on release. The final string is 21 px long. The maximum draw was reduced from 19.215 to 17.85 px to prevent a 0.184 px increase in wood length. The lower limb cleared the toe by at least 1.39 px in the final video check. The translated mask test found only 0.723 px to spare at the male jaw. Revisit this with inked edges.

Use `node scripts/marionette/verify-families.mjs kobold` with Vite running to reproduce the fit, equipment and mask comparisons. The final 21-second [reel](comparisons/kobold/sequence.webm) decoded at four distinct samples. The motion review covered the sequence and the last 144 bow frames in both directions. No skin or world effect has been accepted.

The Node 24 kobold checkpoint passed 843 Marionette tests, 16 Chromium scenarios, lint, type checking and 82 integration tests. The browser test checked both native widths, 96 and 120 px, across 44 sheets and both directions. The first run failed to import the JSON fixture under Node 24. Reading the fixture as UTF-8 fixed the harness. All nine family checks reproduced against the running studio. The 212,816 proxy anchor projections stayed within 0.00001 px. The production build and studio exclusion check passed. The existing chunk warning above 500 kB remains.

## Golem and rigid gauntlets

From fc5e236f the [golem study](comparisons/golem/README.md) brings the [index](studies.md) to 20 of 44 IDs compared and 18 fitted projects across the 10 families studied. There are 31 guides and 245 sampled poses. The orc and golem volume comparison holds all 33 joint positions fixed. The loaded stop lowers the pelvis by 1.65 px without moving either support. The two measured grips are 18.2 and 22.1 px apart. Keep the 30 to 162 degree hinge range separate from other broad bodies.

The [28.5-second clip](comparisons/golem/sequence.webm) shows both approaches and strikes, arm extension, two-handed contact and turning. The first turn showed a stray palm marker. Tying the marker to the nearer cuff exposed a second defect. The glove jumped about 16 px in a single frame when the layer changed. Switching at the projected crossing brought the visible palm step below 2.25 native pixels per frame at 24 fps. The eight review frames and the automated 132-frame sweep cover both crossings. Recheck the elbow pin through the loaded walk with illustrated plates. No new skin or gameplay binding is approved here.

With Vite running, `node scripts/marionette/verify-families.mjs golem` reproduced the width, fit, equipment and rigid plate boards. `node scripts/marionette/reel.mjs golem` recorded 684 frames. Four separate timeline samples decoded in Chromium. The Node 24 command `npm run measure:marionette` checked 227,456 projected anchors, with maximum drift below 0.00001 px. The run passed 867 Marionette tests, 17 Chromium scenarios, lint, type checking and 82 integration tests. The production build and studio exclusion check passed with the existing chunk warning above 500 kB.

## Lepus and free hand clearance

After ed471f29, [Lepus](comparisons/lepus/README.md) brings the [body matrix](studies.md) to 22 of 44 IDs with comparisons, 20 fitted projects and 33 guides with 259 sample poses. The two human references use the shared controls. The 11 remaining families need measured studies. There are still no accepted replacement skins. The female and male crowns measure 66 and 65 px above the ground. Their outlines with ears reach 90 and 89 px. The covered ear roots are estimates.

The first staff attempt failed reach on all 101 samples. A lateral clearance test lets the gem pass beside tall ears. The first video then exposed a hand covering a boot. Extending stride clearance to the in-place turn and the free hand during a staff cast corrected that across all 25 biped guides. Three shared short profiles initially failed the mirror test because the stride moved the wrist in depth. The corrected turn keeps the arm on its original depth plane. The [before and after frames](comparisons/lepus/README.md#movement-and-equipment) include both facings and the weakest poses. Recheck the 0.78 px approach and recovery gap against finished boots.

The [updated controls](evidence/controls.webm) and [Lepus sequence](comparisons/lepus/sequence.webm) run 30.5 and 23 seconds respectively at 24 fps. On Node 24, `node scripts/marionette/verify-reels.mjs` decoded 12 videos and passed 51 motion checks including both rows of the [two-window recording](evidence/formation.webm). Four samples of a second Lepus recording matched. `node scripts/marionette/verify-families.mjs` reproduced the comparisons with Vite running. The first inventory check after adding the Lepus review link detected a stale index. Regenerating with `node scripts/marionette/studies.mjs --write` brought it up to date.

The Node 24 run of `npm run measure:marionette` passed 914 Marionette tests, 18 Chromium scenarios, lint, type checking and 82 integration tests. The 242,096 projected proxy anchors stayed within 0.00001 px. The 25 biped guides each ran a 201-sample turn and a 201-sample staff cast against both boots. `npm run test:quick` passed 25 tests. A fresh Chromium window opened the local GM route on WebGL2 and showed six Cast entries without alerts at phase 0.76. The production build and studio exclusion check passed. The warning about chunks over 500 kB remains.

## Grimalkin, crouch and the bow

Starting from 412fe7b8 the [Grimalkin study](comparisons/grimalkin/README.md) brings the matrix to 24 of 44 IDs with comparisons and 22 fitted projects. The 35 guides include 277 poses. Original proportions in the archive remain hypotheses. After the first blind comparison the expanded four-parent comparison favored slender and standard. The reviewer had already seen its key, so that last comparison was not fully blind. The short baselines underestimated floor-to-crown height by 10 to 15 native pixels.

The [reel](comparisons/grimalkin/sequence.webm) shows the seven-link tail, independent ears, female knee correction and the short bow. The first transfer drove the knee through the boot silhouette. The bend guides now keep it above the ankle. Sway amplitude follows the body between actions. The [kobold reel](comparisons/kobold/sequence.webm) also reflects that change. A separate full-head mask sweep found a collision the muzzle check missed. The short bow now clears both skulls by at least 2.57 px. The initial male glove envelopes still meet at brace height. Confirm that small overlap and the sword-to-ear margin with the illustrated outlines.

Run `node scripts/marionette/verify-families.mjs` with Vite running. The 12 family comparisons passed. After extending the mask test, `node scripts/marionette/verify-families.mjs kobold grimalkin` reproduced the final boards and reports. `node scripts/marionette/verify-reels.mjs` checked 13 recordings with 58 motion comparisons. `npm run measure:marionette` on Node 24 reimported 256,736 proxy projections with maximum drift below 0.00001 px. The run passed 946 Marionette tests, 19 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion check. Bundles over 500 kB still trigger a warning.

## Ratman ear sets and crossed guard

Starting from 63ceb8e6, the [Ratazana study](comparisons/ratman/README.md) covers ratman/feminine and ratman/masculine. The matrix now contains 26 of 44 IDs with comparisons and 24 fitted projects. The 37 guides include 295 poses. The scarf references favor short slender at 16 px across the shoulders and short standard at 22 px. Both have a measured muzzle, two ears and a ten-link tail. The studio restores both reference pairs. Offline tests compare the other seven ear sets per body.

The [original](comparisons/ratman/before-sequence.webm) and [revision](comparisons/ratman/sequence.webm) each show 720 frames. Lowering the arm during windup resolved a whisker collision that was invisible to the first blade-only check. Testing the blade, transverse guard and palm against the entire head across all 16 combinations found minimum gaps of 1.75, 1.19 and 3.97 px. The [review](comparisons/ratman/README.md#motion-review) includes both directions at seven points. The knees stay at least 1.55 px above the ankles during the filmed strike. The changed draw and grip clear the lower bow limb past the boot. Illustrated ear shape, glove edges and the small gap above the boot during walk remain for the art pass.

With Vite running, `node scripts/marionette/verify-families.mjs` reproduced 13 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 14 recordings and 66 motion comparisons. `npm run measure:marionette` on Node 24 reimported 271,376 proxy projections with maximum drift below 0.00001 px. The run passed 976 Marionette tests, 20 Chromium cases, lint, type checking, 82 integration tests, the production build and the studio exclusion check. Bundles over 500 kB still trigger a warning.

## Draken shoulder registration and horn clearance

Starting from e0aed8b6, the [Draken study](comparisons/draken/README.md) covers draken/feminine and draken/masculine. The [matrix](studies.md) has 28 of 44 IDs with comparisons and 26 fitted projects. The 39 guides contain 313 poses. The original palms favored standard with the chest centers moved 4 and 3 pixels toward the front. Both profiles have flat soles and a humanoid face with a fang. The female opens without a tail. Both can enable the seven-link tail. The three horn shapes have independently registered branches and roots inside the skull.

The [revision](comparisons/draken/sequence.webm) and [first recording](comparisons/draken/before-sequence.webm) each show 696 frames including a turn. In the first film the front horns floated above the scalp. The female staff also touched a horn and crossed the ear. Hidden roots now connect the horns to the skull. The staff inclines to clear the chosen shape. The gemstone passed the six isolated horn and face masks with at least 2.36 px of clearance. The closest reviewed female ram contour leaves 1.36 px at rest. Some equipment still passes over hair in projection. Verify those layers with the illustrated sprites.

With Vite running, `node scripts/marionette/verify-families.mjs` reproduced 14 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 15 recordings with 73 motion comparisons. `npm run measure:marionette` on Node 24 reimported 286,016 proxy projections with maximum drift below 0.00001 px. The run passed 1,001 Marionette tests, 21 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion check. Bundles over 500 kB still trigger a warning.

## Infernal tail and horn variants

Starting from ba797daa, [Infernal](comparisons/fiend/README.md) covers fiend/feminine and fiend/masculine. The [matrix](studies.md) has 30 of 44 IDs with comparisons and 28 fitted projects. The 41 guides contain 331 poses. The female uses slender with 26 px between the shoulders. The male uses standard with 28 px. Thirty-six source combinations preserve the measured iris per hair and horn shape. All twelve Draken and Infernal horn projects use their own face registration.

The [revision](comparisons/fiend/sequence.webm) and [first film](comparisons/fiend/before-sequence.webm) show 696 frames each. The pointed tip now pivots as a single piece and clears the palm during the cast. The revised knee guide corrected the female inversion. The reviewer found a minimum 1.55 px above the ankle during the sequence and at least 1.50 px from the tail tip to the shaft in the closest male ram test. The painted layers still need review where equipment projects over the female hair.

With Vite running, `node scripts/marionette/verify-families.mjs` reproduced 15 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 16 recordings with 80 motion comparisons. `npm run measure:marionette` on Node 24 reimported 300,656 proxy projections with maximum drift below 0.00001 px. The run passed 1,031 Marionette tests, 22 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion check. Bundles over 500 kB still trigger a warning.

## Changeling and shape endpoints

Starting from 3382be9a, [Changeling](comparisons/changeling/README.md) covers changeling/feminine and changeling/masculine. The [matrix](studies.md) has 32 of 44 IDs with comparisons and 30 fitted projects. Human uses the shared standard guide. The 43 guides contain 345 poses. The two court controls use slender and standard with spans of 28 and 31 px.

Solo now has Shape change. Swapping the entire pose at the selected phase keeps the rig, modules and grip definitions of each destination together. [Chromium endpoints](comparisons/changeling/README.md#shape-endpoints) compare eight round trips across standard, harpy, centaur and water with direct profile selection. Nine named sockets are checked on all published guides in both directions. The game has no new form selector. The in-game effect and visibility rules remain for the integration stage.

The male source shield leaves four outline pixels one row below the feet on all nine tested outfits. See the [original](comparisons/changeling/masculine-source-shield.png). The first centered proxy missed this when it allowed only 15 px under the grip. The new 23 px drop and higher forearm leave at least 2.44 px above ground. The [film](comparisons/changeling/sequence.webm) adds the reworked staff inclination and shield to the [first sequence](comparisons/changeling/before-sequence.webm). The shield covers part of the upper boot in projection. Retain the white anatomical right sleeve, check the shield depth and review alternate hair against the bow and staff when binding.

With Vite running, `node scripts/marionette/verify-families.mjs` reproduced 16 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 17 recordings with 90 motion comparisons. `npm run measure:marionette` on Node 24 reimported 315,296 proxy projections with maximum drift below 0.00001 px. The run passed 1,055 Marionette tests, 23 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion check. Bundles over 500 kB still trigger a warning.

## Flame Kindled

Starting from e7a74583, [Flame Kindled](comparisons/flame-kindled/README.md) covers flame-kindled/feminine and flame-kindled/masculine. The [matrix](studies.md) has 34 of 44 IDs compared and 32 fitted guides. The two human controls share their parents. There are 45 guides and 363 poses. No playable skin has passed final review.

The [source controls](comparisons/flame-kindled/measurements.md) lead to two skull-mounted flame chains with independent tip motion. Replaying a phase reevaluates the earlier head transform even across action boundaries. The [recording](comparisons/flame-kindled/sequence.webm) and mask checks cover the shorter bow, revised rear knee and tip clearance. The fitted projects also adjust the shield angle and staff grip for the lower shoulders. Helmet clearance and final textures remain open.

On Node 24, `npm run measure:marionette` checked 329,936 proxy projections with maximum drift below 0.00001 px. It passed 1,085 Marionette tests, 24 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion. Chunks larger than 500 kB still trigger a warning. With Vite running, `node scripts/marionette/verify-families.mjs` reproduced 17 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 18 recordings and 97 motion samples.

## Air Kindled

Starting from b918e3fb, [Air Kindled](comparisons/air-kindled/README.md) covers air-kindled/feminine and air-kindled/masculine. The [matrix](studies.md) has 36 of 44 IDs compared and 34 fitted guides. The two human controls share their parents. The library contains 47 guides and 383 poses.

The [source record](comparisons/air-kindled/measurements.md) confirms the raised rear sole on the female vest. The [motion study](comparisons/air-kindled/sequence.webm) shows the support transfer, local lift, preserved floor origin and return to the measured stance. The motion study also covers the two hair streams, shoulder ribbon and female belt. The staff shaft crosses the female hair in front, with the eye clear. The unarmed 96 px crop is too narrow for these studies. Recheck painted layer order and the full frame at integration.

The new [motion matrix](evidence/motion-matrix.json) checked 302,252 posed hierarchies. `node --import tsx scripts/marionette/verify-motion.mjs` reproduced the report independently and now runs in the standard measurement command. All measured errors were below 0.000001 native px. See the [scope and exclusions](posing.md#motion-matrix). `node scripts/marionette/verify-families.mjs` reproduced 18 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 19 recordings and 106 motion samples.

The Node 24 measurement run reproduced 345,308 proxy projections and passed 1,113 Marionette tests, 25 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion. The build still warns about bundles larger than 500 kB. The motion matrix command was tested separately during this run.

## Frost Kindled

Starting from 3f256d62, [Frost Kindled](comparisons/frost-kindled/README.md) covers frost-kindled/feminine and frost-kindled/masculine. The [matrix](studies.md) has 38 of 44 IDs compared and 36 fitted guides. The two human controls use their shared parents. There are 49 guides and 403 poses.

The [source record](comparisons/frost-kindled/measurements.md) maps the 12 hairstyles. The [recording](comparisons/frost-kindled/sequence.webm) shows the default profiles, early stop and both facings. Each project carries three rigid crystal mounts and its own eye and hair registration. Tests use the exposed ice pigment and separate full head masks for sword, staff and bow. The first bow intersected the female hair. The revised grip, shorter bow and neck angle cleared the sampled masks. Final painted parts and armor layering remain open.

On Node 24, `npm run measure:marionette` verified 359,948 proxy projections across 49 guides and 315,052 posed hierarchies. It passed 1,141 Marionette tests, 26 Chromium cases, lint, type checking, 82 integration tests, the production build and studio exclusion. The build still warns about bundles larger than 500 kB. With the local studio running, `node scripts/marionette/verify-families.mjs` reproduced 19 family comparisons and `node scripts/marionette/verify-reels.mjs` checked 20 recordings with 117 motion samples.

## Spark Kindled

Starting from 2d2b2c00, [Spark Kindled](comparisons/spark-kindled/README.md) covers spark-kindled/feminine and spark-kindled/masculine. The [matrix](studies.md) has 40 of 44 IDs compared and 38 fitted guides. The two human controls still use shared parents. There are 51 guides and 423 poses.

The [source record](comparisons/spark-kindled/measurements.md) covers 13 hairstyles, 34 bolts and 152 registered points. Both fitted bodies use slender. The [recording](comparisons/spark-kindled/sequence.webm) shows the sharp windup, fixed contact and early return. The first blade crossed the hair and the first free hand reached the cheek. The revised checks sample the full mask with the active hand, blade, bow and staff. The shield and foreground shaft cover portions of hair. Verify that paint order again in costume. Final artwork remains open.

After the last changes to the palm and neck, `node scripts/marionette/verify-families.mjs` reproduced 20 family comparisons. `node scripts/marionette/verify-reels.mjs` checked 21 recordings with 128 motion samples. The focused run `node scripts/marionette/verify-families.mjs spark-kindled` also checked both palms in 2,340 poses. The [denser sweep](comparisons/spark-kindled/palm-clearance-subframes.json) with `node --import tsx scripts/marionette/palm-clearance.mjs --subframes` checked 46,059 poses. The closest clearance was 0.0371 px at the female braid. Check the rasterized sleeve and the open palm during the cast, which still resembles a short punch.

On Node 24, `npm run measure:marionette` verified 374,588 proxy projections and 327,852 posed hierarchies. All 1,169 unit tests, 27 Chromium cases and 82 integration tests passed. Lint, type checking, the production build and studio exclusion passed. Vite still warns about bundles larger than 500 kB. A separate Chromium context opened the local GM route on WebGL 2 and rendered six cast profiles without page errors.

## Acid and Water Kindled

Starting from 4212c600, [Acid Kindled](comparisons/acid-kindled/README.md) covers acid-kindled/feminine and acid-kindled/masculine. [Water Kindled](comparisons/water-kindled/README.md) covers water-kindled/feminine and water-kindled/masculine. The [matrix](studies.md) has 44 width comparisons for 44 body IDs, with 42 individual guides and the shared human reference. Both liquid pairs use two legs in the current sprites. The continuous base remains available in the studio for comparison. The projected separation between the two soles in a planted crouch ranges from 12 to 19 px. Each female project has an alternate rear contact matching the visible vest pixels.

Each recording covers 996 frames in both directions. The first Acid sequence compressed during sword preparation. Using the local phase of each clip fixed the timing of the brake. The revised shoulder connections, rounded knees and narrower profile keep the trunk attached through compression and turns. The [Acid](comparisons/acid-kindled/liquid.json) and [Water](comparisons/water-kindled/liquid.json) reports compare both materials on all four skeletons. Across 37,760 samples the measured volumes refer to individual envelopes before intersection, with the rigid equipment excluded. The response is still a geometric study.

The 24 head contours include outline pixels. The female Acid crown and Water tide pools needed lower wrist arcs. The latter also needed a later recovery of the neck as the sword returned. The original male Water shield extended four pixels into the row below ground in 54 source samples. The fitted studies account for a 22 px shield drop. The equipment review exposed a doubled hand at the bow and staff because the open palm and the closed grip were both present. A single closed grip draws above the wood. Updated the dependent equipment boards and recordings across families. The shaft may still cross a rear lock. A single boot height missed a collision with the moving Water ankle. The new base and [leg check](comparisons/water-kindled/shaft.json) keep the wood outside the entire outline. Inspect the female thigh at frame 948 with the finished vest.

With Node 24 and the local Vite origin, run `node scripts/marionette/verify-families.mjs`, `node scripts/marionette/verify-reels.mjs` and `npm run measure:marionette`. For one fluid report use `node --import tsx scripts/marionette/measure-liquid.mjs water-kindled` or substitute `acid-kindled`. The current pack has 55 guides, 467 template samples, 807,736 original and edited proxy projections and 353,452 posed hierarchies. Regenerating the guides after the final Water sword revision cleared a stale sweep in the male guide. A separate Chromium session opened the local GM route on WebGL 2 and rendered six cast bodies without page errors.

The first family replay caught an Acid drop project inheriting the Water bow adjustment. Scoped it to the correct material and replayed the two affected families. The 22 family checks and 150 motion checks across 23 recordings passed.

The expanded `node --import tsx scripts/marionette/reimport.mjs` check imports 165 independently edited pieces across all 55 guides. The sleeve, glove and weapon each retain their own anchors. Maximum contour error in the grip pose was 0.0000144 px. The maximum socket error during motion was 0.00000566 px. Reflected vertices matched in all sampled poses. These measurements cover the geometric controls. Painted parts still need a separate round trip.

Node 24.23.0 passed 1,233 Marionette tests, 29 Chromium checks, 82 integration tests and 25 quick tests. Lint, type checking, the production build and studio exclusion passed. Vite still reported minified chunks over 500 kB. The reimport extension also ran separately after the main measurement pass. The camera test measured 0.840125 and 1.03675 CSS pixels per native pixel for GM and player respectively.

## Human guides and first painted binding

Starting from f3c9948d, the [human comparison](comparisons/human/README.md#registered-guides) adds human/feminine and human/masculine. All 44 body IDs have a fitted development guide. The [57 guides](guides/index.json) contain 481 samples including the 13 shared or special controls. The female crown is an estimate based on six hairstyles. The 39 px width and Y 11 crown won separate blind comparisons in both facings. The bare male retains his original face.

The [vest study](comparisons/human/README.md#illustrated-vest) binds one part of the 401 outfit slots. It covers the male human with vest, bare head, plain detail and no beard. The [source review](../sprite-studies/production/illustrated/marionette/human/review.md) links 16 costume and glove parts and nine bare hand drawings. Bare hands are the default. The posing room and a development-only reference in both table windows use the same atlas and skeleton. The saved actor, game editor, sheet, equipment rules and public projection are unchanged. The inventory above counts complete catalog entries. No finished skin has been accepted yet.

Use Node 24 with Vite on port 5173 for the family and recording checks. The offline checks use the dependencies in scripts/player-art.

```sh
node scripts/player-art/marionette-human.mjs
node scripts/player-art/marionette-human.mjs --hands
npm --prefix scripts/player-art test
node scripts/marionette/verify-families.mjs human
node scripts/marionette/verify-reels.mjs
npm run test:quick
npm run measure:marionette
```

- The two offline packer comparisons, 53 player art tests and 25 quick tests passed. The 22 family checks ran during this stage. The human family ran again after the grip changes. The west and east controls and painted versions have [40 s](comparisons/human/sequence.webm) and [50 s](comparisons/human/vest.webm) recordings respectively. Chromium checked motion in 194 regions or intervals across 25 recordings.
- The [matrix](evidence/motion-matrix.json) exercised 366,252 posed hierarchies. Reimport exercised 171 independent edits and 837,016 proxy projections with maximum contour error 0.0000144 px, socket error 0.00000566 px and zero reflection error. The painted pieces still need a separate editable round trip.
- The [painted contact test](comparisons/human/vest-contacts.json) passed 4,134 samples for two hand treatments over 16 applicable actions and a sequence. It exposed the prior free palm and weapon intersections. Playback review caught the missing stand and early contact with the waiting sword. The [pickup revision](comparisons/human/README.md#waiting-sword-and-return) covers both. These measurements do not certify every item or identify an acceptable silhouette on their own.
- The GM and player page used 0.840125 and 1.03675 CSS pixels per native pixel. Their main skin, trim and cloth colors matched the reference actor in both directions. The original lighting and cell alignment are preserved for comparison.

The [second playback](comparisons/human/vest-playback.json) took 50.005 s at normal speed with zero dropped video frames. Frame series confirmed clearance at the former problem moments. The guard still passes in front of the rack tip briefly at full extension. This playback does not benchmark real-time rendering. Node 24 passed 1,255 Marionette tests, 32 Chromium scenarios and 82 integration tests, including the two-window comparison and separate rack check. Lint, type checking, production build and studio exclusion passed. Vite still reported chunks above 500 kB.

The studio preview still excludes turn, bow and brawl. The real sheet and editor, live actor replacement, more clothing, item-specific choreography, a lit cast, elbow deformation alternatives, remaining family production, world effects and final performance trials remain open.

## Human portrait pilot

The [local portrait](comparisons/human/README.md#local-portrait) uses the male vest binding from 7250a686 in the actual character sheet and appearance editor when the development URL contains `?vest`. The neutral frame shares one renderer per page and an LRU cache of up to 24 static images. Removing the query restores the ordinary portrait. A saved character keeps the original IDs and colors. The preview excludes armor, held gear, alternate heads, beards, effects and uploaded photos. Gameplay has no default switch to the new skin.

The [portrait test](../../tests/e2e/marionette-portrait.spec.ts) checks native rows, mirror, a single context, the desktop and phone layouts, fabric editing, ordinary fallback, save, reload, deterministic randomize, cancel and real JSON export and import. A cold browser run under concurrent load exceeded the original five seconds before mounting the sheet. The test allows twenty seconds for that initial load. A separate [art review](../sprite-studies/production/illustrated/marionette/human/review.md) compares edge quality in the actual editor.

The previous miniature tests looked for individual DOM canvases on the board. The development renderer now exposes the neutral image only for a token in the current projection. Tests confirm the IDs are present on a ready Three board before comparing the source pixels. The first suit run caught an ID mismatch because the editor displays armor after the additional civilian clothes. The test now selects the named weight and verifies its pressed state.

```sh
npx vitest run tests/appearance-masks.test.ts tests/pixel-art.test.ts tests/pixel-art-render.test.ts --maxWorkers=1
npx playwright test tests/e2e/pixel-art.spec.ts --grep "legacy import through customization|Kobold and Human scarf accents|only miniature choices|pixel art editor isolates" --workers=1
VAGABOND_FACE_REVIEW=human VAGABOND_SUIT_REVIEW=1 npx playwright test tests/e2e/miniature-review.spec.ts --grep "GM Desk human" --workers=1
npx playwright test tests/e2e/gm-three.spec.ts --grep "published health" --workers=1
npm run measure:marionette
```

The appearance tests passed 138 cases. Four existing editor checks passed, including the 320 by 480 viewport. All 72 human source images matched the editor in the original rendering path, across both bases and both directions. The new vest remains a separate pilot with only one supported base. The player projection returned the visible skeleton and no image for the unpublished enemy. The two-window recovery and camera test also passed. The full study gate passed 1,255 unit tests, 33 browser checks and 82 integration cases. The build still warns about chunks over 500 kB. A scan found no portrait or actor inspection hooks in the production JavaScript.

## Human shirt and plate preview

The [shirt and heavy armor comparison](comparisons/human/README.md#formal-shirt-and-heavy-armor) adds 20 illustrated parts for `human/masculine`. The user brief requests a shirt. The corresponding catalog entry used here is `court` (Gala). The other new ID is `heavy-armor`. Together with `vest`, this is three of the 401 outfit slots in a development preview. No outfit has finished the full acceptance sequence. Armor is an appearance selection here. Equipped items, gameplay events, the remaining faces and the female body still require bindings.

The first test comparing the head layer found 354 differing pixels. All 1,840 painted pixels matched after correcting the court neck by one pixel. A drawing order review then found the cuff covering most of both bracers. Reordering the heavy armor alone restored the silver. The final eight-by-eight sampling check measured 34.34 and 36.34 square native pixels at rest without gloves. All 12,402 contact samples passed. The review covered 35 frames from the final video. The playback smoke test decoded 26 recordings and passed 258 motion checks.

Run against Vite with Node 24. The offline checks read the committed data by default. Regenerate the contact file only after review using `--write`. Recording the comparison with `node scripts/marionette/reel.mjs outfits` replaces its video.

```sh
node scripts/player-art/marionette-clothes.mjs
node scripts/marionette/vest-contacts.mjs
node scripts/marionette/verify-reels.mjs
npm run measure:marionette
```

The wardrobe gate passed 1,255 unit tests, 33 browser checks and 82 integration tests. Lint, type checking, API build, web build and the production exclusion scan passed. Vite still warns about large chunks. The final review confirmed the bracer correction in both facings in all three views.

## Transfer and clean checkout

At 2c609145 a fresh detached checkout with Node 24.23.0 used `npm ci --no-fund --no-audit --prefer-offline`. npm reported two unapproved esbuild postinstall scripts. The index and expanded reimport test reproduced all 165 edits and 807,736 projections. The [transfer procedure](posing.md#moving-a-project-between-checkouts) preserved the complete project and produced identical screenshots between checkouts in both directions. The clean checkout reported no tracked changes. The [human vest trial](comparisons/human/README.md#vest-registration-trial) was added afterwards. The later human study checks the crown estimate against the isolated layers.

At 023365e4 the local Node 24.23.0 build passed, as did `npm run test:quick` (25 tests). A second detached checkout used `npm ci --no-fund --no-audit --prefer-offline` with the same lockfile. npm reported unapproved postinstall scripts for two versions of esbuild. No approvals were added. The independent `npm run measure:marionette` at 023365e4 passed the archive, guides, study index, 720 Marionette tests, nine Chromium cases, 82 integration tests and production build. The build contained no development study entry or Pixi runtime. Git reported no changes in that checkout. Vite still warned about chunks over 500 kB. The separate [project transfer test](posing.md#moving-a-project-between-checkouts) preserved the full JSON and both projected stages on two runs. A new Vite origin and an empty Chromium context received the file each time. This covers the editor project format at this revision. It leaves gameplay save migration and the final release rehearsal open.

## Work queue

1. Lock human bare/vest from the approved catalog. [Landmarks](evidence/landmarks.json), [isolated layers](evidence/layers.png), [native controls](evidence/approved-board-1.png) and [pose comparison](evidence/motion.png). At Punch 0.52 the vest retains 34 skin pixels near the old wrist, court 25, coat 19 and scarf zero under the same test. Inspect the hidden sleeve before final binding. No existing game art was changed.
2. All body IDs have width studies and fitted guides. Preserve the proxy contract, special demonstrations and joint continuity across painted changes. Add the editable painted round trip and compare rigid, deforming and swapped elbow variants.
3. Complete human end to end, then difficult families, then the remaining legal appearance and equipment matrix. Record sources, masks, manual reviews and unresolved cases per family.
4. Implement world effects, starting with Burn, Zap, Raise, Ward, Portal and Frostburn. Test all legal modes, outcomes, recovery and privacy.
5. Check full builds, cold start, 30 and 60 actors, phone emulation, 1,000 actions in 15 minutes, the final clean checkout and two consecutive clean art reviews. These checks remain open for the completed art and effects.
