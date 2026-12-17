# Native PixiJS battlefield migration

Work only on `migration/pixijs-hd2d`. Based on full-stack 99d5b319 and its illustrated diorama continuation through 00c7d37a. Git deployment for this branch is disabled. No production integration.

Use Node 24 and `npm ci`, then `npm run dev:pixi -- --host 127.0.0.1 --port 5221`. Open [/mesa-local/gm?battlefield=pixi](http://127.0.0.1:5221/mesa-local/gm?battlefield=pixi) and select Diorama. This mode defaults to Pixi for square dioramas. Use `?battlefield=legacy` for fallback. The standard dev and build commands retain legacy by default. The GM opens the matching player backend. Use `node --import tsx scripts/battlefield/review.ts` for the six legacy fixtures and append `--native` for the migration. Screenshots are evidence only. They are never loaded by the application.

See the [ownership and resource guide](architecture.md) for the scene boundary, invalidation and extension points.

## M1 camera and textures

One lazy WebGL renderer per board, one retained world, no Pixi ticker. The native canvas draws the base material and grid. Scroll and pinch use the existing accessible controls. The view-sized buffer follows the scroll region and Pixi applies the origin and cell scale. Floor depth is 0.58. Coordinate inversion precedes the existing relief and grid picking. The player starts from the public projection. Context restore requests a draw. Unmount releases the scene and its private texture cache. WebGL initialization errors return to the independent legacy view.

The Three study informed the fixed camera and separation of public state. The earlier Pixi pilots informed the retained camera group, nearest sampling and on-demand draws. There is no captured encounter texture or GPU readback to marker canvases.

[Legacy seed 32](legacy/32-player.png) · [Native foundation](native/32-player.png) · [Pan after pinch](native/pan.png) · [390 × 844](native/narrow.png)

Chromium, 1440 × 960. GM board width 628.56 → 722.83 after wheel → 1301.08 after pinch. Zero additional GM draws during one settled second. Hidden archer absent from player markers. Five projection tests through 250%, 79 integration tests and 22 quick tests passed. Narrow player labels crowd the figures and the controls overlap. Physical touch and context recovery still need verification.

## M2 live furnished tavern

The wooden diorama path uses retained Pixi plates for the floor, raised timber and access stairs, rugs, joined walls, windows, columns, shutters and doors, tavern signs, furniture, lamps, masks and hearth. It consumes the existing wall runs, bay selection, furniture variants, ground shifts, light reach and cast calculations. The local light film is a 12-sample-per-cell texture. User artwork and generator data remain independent of the renderer. Reconciliation owns plates by marker or wall cell. A changed texture key updates only that asset. Static camera changes skip resource work. Other surfaces and underlays keep the legacy backend until their passes are available.

[GM pairs](gm.jpg) · [Player pairs](player.jpg) · [Full-frame differences](comparison.json). Each sheet shows legacy on the left and native on the right, ordered 7, 19, 32, 49, 81, 106. Same dim settings, actors, 1440 × 960 and fit. Run `node scripts/battlefield/compare.mjs` after both captures. Mean channel delta is the absolute RGB difference averaged over the entire viewport. The second measure counts pixels with mean absolute RGB difference at least 48. UI pixels dilute both, especially for GM. They are diagnostics only.

Review caught the public outline crossing the walls, a tall southern cutaway, mirrored western leaf origin, bright seating, and missing cast and lamp softness. Corrected the projection and palette and retained the softer result. Plate sampling, contact gradients, window masks and wall-core texture still differ at pixel scale. Actor art and captions remain in the legacy actor layer at this checkpoint, so final foreground acceptance needs M3–4. A production-mode build and 50 targeted tests passed.

## M3 actors

Shared hero composition now returns ink bounds, traced attachment points and weapon and hand masks. Customized heroes, portraits and bestiary plates use per-view appearance caches, direct Pixi sprites, the existing projection and material lookup, and the original remains atlas. Both views keep semantic buttons, footprint cells, captions and health controls in React for now. Actor bounds position public labels. The test checks the actual native actor ID list for the omitted archer and rejects DOM actor canvases or scenery in the native grid.

[East](native/32-player.png) · [West and remains](native/west-32-player.png) · [West reference](legacy/west-32-player.png) · [GM west](native/west-32-gm.png). For opposite-facing checks set SEEDS to 32 and append --west to each review command. In the first render the old footprint fill hid large creatures. Making the hit region transparent fixed this. The miniature review passed silhouette, scale and equipment in both facings. Nim uses the ink midpoint on a two-cell base. Bran and Fia keep their different heights with the same baseline. Retained sharp nearest sampling, adjusted the centaur contact, mask glow, knife glint and label spacing. No illustration edits.

36 targeted tests and all 21 legacy Playwright cases across gm-diorama, gm-public-diorama and gm-relief passed. The native six-seed walkthrough checks both windows separately. Rare body plans, NPC variants, immersed creatures and defeated poses still need wider visual coverage.

## M4 routes, occlusion and camera follow

[Recorded traversal](native/travel.webm) · [Behind the table](native/behind.png) · [Player zoom](native/follow.png). Set SEEDS to 106 and run the native review with --travel. The recording uses a 4× longer animation clock for inspection. Run `node scripts/battlefield/playback.mjs` to sample frames. It is not a performance sample.

Pixi samples the existing accepted route clock for the figure, hand masks, contact, shadow and row order. The existing interruption, public route validation, teleport and reduced-motion behavior remain authoritative. Motion fades crossed foreground props and resting cutaways reveal only the overlapping part. The GM drag carries a local fractional offset, while selection and placement still resolve from the canonical cells. A first recording exposed a stale frame during a viewport resize. Redrawing in the resize callback and withholding the board until its assets arrive fixed the visible strip.

Chromium verified a drag stayed private until release, both torch bearers moved out and back, the player animated and settled, one actor walked 11 legal steps to a table aperture, and the player followed zoom from 1388.81 to 1745 px board width. The final canvas origin matched the viewport to within two pixels. The refreshed playback is 16.76 s at 1440 × 960. 23 projection, route and presentation tests and eight legacy Playwright cases passed. Moving floor illumination still needs interpolation. Drag and label controls remain accessible HTML.

## M5 environmental lighting

[Light and door pairs](lights.jpg) · [Measurements](lighting.json) · [Moving torch bearers](native/travel.webm). Seed 32, --lights, first legacy then native, followed by `node scripts/battlefield/compare.mjs --lights`. The two columns show matching player views in daylight, penumbra, darkness, then with the entrance open and closed. All doors and light levels were changed from the GM controls.

A native WebGL mesh blends premultiplied samples before applying the field to the floor. A single step reuses the previous and current cached fields. Longer trips use at most six interpolation intervals. This preserves static occlusion and elevation at the endpoints and avoids a new image upload per display frame. The existing optical field, ray visibility, colored sources, reflective material response and directional cast functions are shared. Tactical light coverage stays authoritative in the domain.

The three levels and the door cycle produced four unique field builds and four simultaneous sources. Sampled resident texture size after the sequence was 1,927,268 bytes, excluding renderer targets, drivers and decoded CPU images. The mean RGB channel differences were 3.18–4.05. 32 focused tests, TypeScript, both window paths and another movement recording passed. Interpolated casts still use the destination orientation. At M5 simultaneous trips used one clock for the field. The readiness pass below corrects staggered starts. Ice receivers remain for M9.

## M6 materials

[Original](legacy/materials-32-player.png) · [Native](native/materials-32-player.png) · [Desk](native/materials-32-gm.png) · [326 reviewed entries](../sprite-studies/production/combat/vfx/integration/inventory.md). Run the review with SEEDS=32 and --materials. The test checks the union of reference profiles and both fit tables against the illustrated inventory. All five sheets were reviewed. Keep the existing 41 specialized finishes. Among the ordinary entries the archmage gem, blink dog trail and stone colossus runes now get a cold accent without adding a light source.

Cached painted-region masks keep bright pigment independent of ambient shading. Sharp contours sit beside a faint, localized halo. Crystal facets receive no halo. Gel, water and spirit fills keep their ink and reduced contact. The two blades on Nim use independent cold and fire carry masks. We rejected shifting labels sideways to avoid small transparent margins after seeing the ghost identified under the statue. Two vertical rows now fit both names and bars.

Eleven tests passed for the inventory, selective pigment, compositor and carried equipment, along with type checking and both browser windows. Static comparisons confirm the treatments at 100%. Generic tint keys remain vulnerable to palette changes.

## M7 illustrated impacts

[Legacy recording](legacy/combat.webm) · [Native recording](native/combat.webm) · [Fire](native/hit-fire.png) · [Ice](native/hit-cold.png) · [Acid](native/hit-acid.png) · [Shock](native/hit-shock.png) · [Area](native/burst.png) · [Returning dagger](native/blade.png). Seed 32 with --combat. The first nine types and all seven responses came from manual two-target attacks in the GM interface. The area and untyped throw use the presentation subscriber with synthetic visible events. Frames are sampled in real time, so exact cel times can differ.

Both backends use the same pigment correction, cel timing, strike placement, wave planner and wave stamps. Pixi draws pooled sprites from a shared sheet. Foreground contact is above the body, frost and acid film behind it. A targeted bolt originates at the elemental carry tip, staff or profile socket. Field contacts intersect the projected footprint. Short additive light reaches the receiving floor. A returning throw substitutes a temporary unarmed composition. Revealed health increases trigger a brief restorative accent. This is a visual approximation and could also fire on a manual correction. No new combat or network fields.

16 focused tests, TypeScript, nine existing browser tests and the two-window replay passed. The manual picker excluded the private marker. Native playback created no legacy impact nodes. The readiness pass covers public health changes. Throw synchronization through real damage resolution and line turns around multiple targets have narrower gameplay coverage.

## M8 natural terrain and contact

[Forest reference](legacy/forest.jpg) · [Native](native/forest.jpg) · [Crossing reference](legacy/crossing.jpg) · [Native](native/crossing.jpg) · [Bridge](native/bridge.jpg) · [Water](native/water.jpg) · [Playback](native/ford.webm). Set MAPS=forest,crossing for scripts/battlefield/environments.ts. Use MAPS=crossing and --native --ford for the 11 keyboard moves, including a bridge crossing, wading and returning to the deck. Both windows use the generated board and real controls. Assertions check public positions and immersion. 46 focused tests and type checking passed.

The shared SVG terrain description becomes one runtime material at up to 56 pixels per cell and 3072 pixels per side. The lazy SVG serializer is a bundle cost. No DOM scene is mounted to make this texture. Contours use only material cells, cutaways, gangway and hull. The registry retains the terrain on actor changes. Detail wear, scenery, layered groves, contact and casts have separate keys. A material edit rerasterizes the contour layer as a whole. Relief uses smaller chunks. Immersion modifies texture coordinates, reflections sample the composed appearance once and a short wake stays where the actor stepped.

The initial river showed an abrupt lighting rectangle. Extending the actual optical film and sky wash to the same margins removed it. A caption offset during travel came from reading a moving HTML box against a stationary target. The labels now use projected world coordinates. Kept the quieter dense scenery palette after a higher saturation comparison.

## M9 caves and elevation

[Ice cave reference](legacy/iceCave.jpg) · [Native](native/iceCave.jpg) · [Rock chamber reference](legacy/cave.jpg) · [Native](native/cave.jpg) · [Edited pit reference](legacy/pit.jpg) · [Native](native/pit.jpg). Use MAPS=iceCave,cave and add --pit with iceCave to exercise the connected two-level depression. Seed 32 combines a raised terrace, ice, a tarn, snow accumulation, blue and violet crystals and an irregular perimeter. Both windows rendered. TypeScript and 32 focused tests passed.

The terrain contours include the existing continuous karst wall course, end returns, fracture edges and strata. Removed redundant basalt blocks and wear marks that appeared to float over the wall. Atmospheric shading now continues outside the grid even without local lights. The passive mineral accent uses the painted facet mask and the existing decorative light path. It respects explicit controls and adds no gameplay light. Compared with the unlit treatment the pale highlights help separate crystal from snow. Retained the original ridge and tarn silhouettes. Label scoring now considers vertical distance as well as horizontal displacement.

## M10 maritime structures

[Ship reference](legacy/sailingShip.jpg) · [Native](native/sailingShip.jpg) · [Fishing reference](legacy/fishing.jpg) · [Native](native/fishing.jpg). MAPS=sailingShip, seed 32, then SEED=49 and --fishing. The two generated vessels have different silhouettes, rigging, cargo and aft decks. Both appeared in the GM and player windows. TypeScript and 38 tests passed, including 100 generated hull registration checks.

The shared hull solver now emits a sequence of fitted illustration strips. Native Pixi uses the strip slope, gate and projection to position hull faces, rails and two discontinuous rows of reflected ink. A dark deck silhouette grounds the vessel. The figurehead uses a skewed anchor over the tapered tip. The masts, stairs, cargo and helm remain editable plates. The first implementation treated hull markers as individual objects. Suppressing those faces when a continuous hull exists keeps the wooden seams and waterline together. The reflection remains still at rest. Rotated custom vessels still need a separate capture.

## M11 catalog

[Rooms and wilds](catalog/0.jpg) · [Caverns and water](catalog/1.jpg) · [Settlements and field structures](catalog/2.jpg) · [Temples and shrines](catalog/3.jpg) · [Industry and civic spaces](catalog/4.jpg) · [Coasts and winter](catalog/5.jpg) · [Inventory and measurements](catalog/scenes.json).

Run scripts/battlefield/environments.ts without MAPS once per backend, then node scripts/battlefield/catalog.mjs. The two local production builds were served separately. All 72 environment IDs generated on seed 32 with three representative heroes and an archer, thug and wolf. Each was opened through GM Desk and a separate player window at 1440 × 960. The survey confirmed six public actors, matching board widths and no page or console errors. The player sheet pairs show snapshots, not alternative data sources. Mean absolute RGB differences on JPEG captures were 1.87–7.91 out of 255, averaging 4.93. The largest estimated player texture set was 13,874,920 bytes. JPEG error and label displacement contribute to this measure. It is not a quality threshold.

All six sheets were reviewed. Seven Shrine had the highest mean difference, mostly palette, small-scale sampling and labels. Keep the matching silhouettes. Controls retain separate, accessible hit targets. Track repeats extend to the station perimeter. Clipped fence and palisade joins, deck spans, painted beds and edge runs use shared layout data. A small off-grid dune accent was added after the catalog capture. The 72 pairs cover one generated layout per ID, with separate multi-seed tavern and variant vessel reviews. Custom imported backgrounds, hex and flat maps remain on their previous rendering paths at this checkpoint.

42 focused tests and TypeScript passed. The perspective audit verified 283 plates and seven parallel surfaces. The SVG serializer adds a lazy 205 kB uncompressed chunk. Source images are cached only for bundled terrain paths. The broader sweep passed 484 of 485 checks. The sole mismatch was a stale northern-route example missing the greatsword cleave flag. Regenerating it changed one line. The four-board archive round trip then passed. No rules, live saves or storage formats changed.

## M12 tactical play and editing

[Reach](native/reach.jpg) · [Legacy cone](legacy/guide-cone.jpg) · [Raised native cone](native/guide-cone.jpg) · [Wall playback](native/wave-wall.jpg) · [Placement shadow](native/placing.jpg) · [Barrel after movement](native/moved.jpg) · [Original equipment](native/equipment-before.png) · [Armor change](native/equipment-after.png).

Tactical drawing consumes the existing movement, target, threat, coverage, inspection, selection, placement and area data. Selection corners and area perimeters stay visible in front of large actors. A matching template temporarily yields to an illustrated wave. Earlier versions put the cone behind large bodies and used low contrast on reach cells. The final pass raises the cone, boosts the grid while targeting, aligns repeating paving textures, highlights flankers on focus and moves grass and soft-ground disturbances into the same short-lived pool as wakes. React retains accessible controls, labels, warnings and inspectors.

Run scripts/battlefield/tactics.ts with and without --native. Both backends passed actor selection, temporary reach, public sphere visibility, four templates, five playbacks and archive equality. On native run SEEDS=32 with review.ts --native --edits for participant duplication and removal, barrel placement, move and removal, and changing the hero's equipment. The public actor list excluded the hidden archer and the edited save survived a GM reload. The six edit actions took 653, 286, 309, 214, 529 and 269 ms respectively in one development run including browser automation, input and synchronization. Use the independent measurements below for rendering cost.

64 focused tests and TypeScript passed. All 30 earlier Playwright checks across diorama, public diorama, relief and environment passed on the legacy route. The native scripts exercise representative interactions. They do not exhaustively replay every combination of targeting, flanking, inspector and placement state.

## M13 shared applications

[Keyboard inspector](native/inspect.jpg) · [After WebGL recovery](native/restored.jpg) · [Imported background](native/underlay.jpg) · [League fallback](legacy/league.jpg) · [League native](native/league.jpg).

Use npm run build:pixi, preview the result on 127.0.0.1 port 5232 and run node --import tsx scripts/battlefield/integration.ts. This build mode enables native rendering in GM Desk Diorama, player presentation and League Diorama, including after offline navigation. The normal application still supports the explicit query. Square underlays use the existing validated map image and scale. The public adapter consumes only the published image. The separate flat editor and hex boards retain their existing renderers.

The browser installed the local table, then went offline. Both windows rendered the furnished tavern. A player reload reacquired a sanitized scene, arrow keys and Enter inspected the wall, and a keyboard move in the GM window reached the player. Simulated WebGL loss and restoration recovered the same board. Reloading a saved image-backed encounter rendered the imported floor. Denying WebGL produced the expected warning and a working legacy League board. At 390 × 900 the native League test changed ambient lighting, rolled an enemy attack resistance, applied it, reloaded mid-escape, confirmed the saved 20 and verified four Luck, one action spent and restored movement. The comparison led to a thinner, luminous rim for available movement cells. No failed requests or API calls after disconnect. These are local Chromium checks, including keyboard and accessible names. Screen readers, remote clients and physical devices were unavailable.

22 quick and 79 integration checks, including type checking and the dependency boundary scan, passed. Offline service workers already follow lazy chunks and asset allowlists. No change to rules, storage or offline policy.

## Phase V scale and occupancy review

Run node --import tsx scripts/battlefield/scales.ts against the Pixi preview. The paired sheets compare the same public projection, grid and camera on the two backends. Each screenshot follows a real camera update. There are 48 captures across 50%, 65%, 100% and 150%, with the three light conditions rotated through the rows. Full-size originals are written locally in test-results. These contacts are scaled for review.

| View | Empty | 6 visible | 60 visible |
| --- | --- | --- | --- |
| 1440 × 960 | [Desktop](scales/desktop-0.jpg) | [Desktop](scales/desktop-6.jpg) | [Desktop](scales/desktop-60.jpg) |
| 390 × 844, DPR 2 | [Emulation](scales/phone-0.jpg) | [Emulation](scales/phone-6.jpg) | [Emulation](scales/phone-60.jpg) |

The [first phone pass](scales/phone-before.jpg) exposed extensive label collisions on both backends. The retained revision uses published numbers or initials for ordinary creatures on boards with 20 or more actors, and just their health bars below 38 CSS pixels per square. Hero details, conditions, effects, accessible names and inspected captions remain available. Full-name labels fit ordinary scenes. Very small crowds still require zoom or inspection to distinguish individuals. The 60-person stress case deliberately repeats the same bandit appearance. The unrevealed archer stays in the source encounter.

Review priority followed the supplied weights. The 25% identity and 20% spatial checks favored the original artwork, fixed projection and aligned furnishings. The 15% readability check rejected full crowd captions. The 15% lighting review favored restrained falloff with sharp silhouettes. The 10% reuse check favored one renderer and one public projection. The remaining 15% is assessed by the performance run. These are qualitative decisions, with no synthetic aggregate score. Five public diorama browser regressions and type checking passed after the caption changes.

## Phase VI reconciliation and regression checks

The retained plate registry now skips unchanged bindings as well as avoiding redundant decodes. Failed image requests can be tried again. Removal releases the temporary waterline frame and any foreground fade reference. The field clock runs until the longest remaining light-bearing trip finishes, with intermediate samples taken from each lamp's own offset and duration. Separate tests check the clocks, the positions of two carriers and the caster art. Cast directions are still computed from committed positions.

A scroll and ResizeObserver notification sometimes submitted the same follow geometry twice in one frame. The first 60-actor probe recorded 270 drawing callbacks in 135 intervals. The geometry check cut the comparable follow run to 134 callbacks in 133 intervals. At DPR 1 the renderer now keeps device-pixel grid geometry across zoom changes. At higher DPR it preserves one CSS pixel. The viewport counter-translation avoids moving the canvas layout box when scrolling, and caption observers persist across zoom. The inactive board submits no frames. The migration modules and review scripts were formatted as a group.

[Measured flank preview](native/flank.png) · [Health recovery](native/healing.png) · [Verified pan](native/pan.png) · [Updated recording](native/travel.webm). The new native browser regression found the public health bar was current while the healing effect saw old cached geometry. Using the latest public token health fixed it. Seven native and legacy checks passed across tests/e2e/gm-pixi.spec.ts and gm-public-diorama.spec.ts, including all four facings, healing, preview versus committed movement, hiding a cabinet and participant, and switching the GM camera during presentation. The native production-mode preview also passed its offline, loss and restoration, edit, wheel, pinch, travel and follow checks.

The final broad sweep passed 1,011 tests in 45 battlefield, League and GM files. The winter example archive had the same omitted cleave flag as Northern Route. The one-line regeneration matches the fixture and passed round-trip validation. All 79 integration checks, including dependency boundaries and TypeScript, passed. These counts overlap.

## Performance evidence

[Final measurements and reproduction](performance.md) · [Camera diagnostics](camera.json). All six workloads had zero idle draws. Desktop pan reached 59.6 FPS. Zoom reached 53.3, 54.1 and 56.4 FPS at 6, 30 and 60 actors. The first two fell short of 55 FPS. The separate camera diagnostic temporarily suppressed labels and other layers to measure their contribution. Those variants were excluded from the application. Physical mobile and remote network validation remain outstanding.
