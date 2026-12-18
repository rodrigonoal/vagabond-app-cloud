# Project Marionette | Player roster

Integrated on `spritework` for visual review, not a collection release. Use Node 24. The [player runtime](../../../../../apps/web/src/marionette/player.ts) uses the character's normalized appearance and equipped items. The sheet, editor preview, GM Desk and player projection share the resting pose. Workshop edits are still isolated from saved characters.

## Application review

[Live views](live-views.png): east above, west below. Left to right: GM rest, GM contact, player rest, player contact. The hammer uses its own two-handed illustration and sockets. The fitted single-bladed axe is reserved for a two-handed axe. Cast and Punch share the same 350 ms clip and wrist trajectory; only the cue differs. On the map, contact follows the encounter's release timing.

[Live holds](live-holds.png): grapple above, Bully carry below. Check both facings. The grappling wrist stays planted while the free wrist acts. Carry uses two wrist sockets; their movement drives the captive during a swing or block. Both actors retain their own marker, selection and tactical position. Test release and movement in both windows with `npx playwright test tests/e2e/gm-bully.spec.ts tests/e2e/gm-gesture-width.spec.ts tests/e2e/gm-travel.spec.ts --workers=1`.

Travel samples Walk on the existing route clock. The grounded costume keeps its painted legs together while the head, arms and equipment move. Airborne Harpies retain their five illustrated wing poses and stow visible gear. Grounded attacks, damage reactions and breathing use the player rig. The original workshop comparison remains available as a control.

## All 22 ancestries and both wardrobes | awaiting visual review

[Motion comparison](wardrobe-motion.mp4) shows twelve bodies at equal scale through a slowed thrust, slash, axe swing and cast. Use the **male Elf in light armor** at top left as the reference for extension, cuff overlap and recovery. Check the Human scarf, Dwarf armor, female Orc vest and Halfling mantle for how much of the arm should remain visible. The [male](male-motion.png) and [female](female-motion.png) sheets show the starting outfits at native scale, not every garment.

In [Pose review](http://127.0.0.1:4382/marionette.html?review), select a gender and one ancestry to compare every outfit for that body. All ancestries shows the current outfit per ancestry. Choose equipment for its usual gesture, or a motion such as Cast or Breathe for its default loadout. Flip the facing, filter flagged rows, or select a frame to open it paused in the rig. Edits are separate for each ancestry, gender and outfit in the current workshop session. Old projects without a gender use the original pilot (female Orc, male otherwise).

The 401 catalog combinations use the game's garment registration or the hand-fitted pilot. [Arm comparison](sleeve-reach.png): original, layered sleeve, single arm. The Halfling mantle and registered outfits use one [illustrated sleeve silhouette](../../../../../apps/web/src/art/atlas/arms.json) for an exposed reach. Sample the idle cuff separately on each side, keep one color and a native-pixel edge, and use skin where the checked mantle hides the arm. Do not add a second moving sleeve. A hand must stay connected even during Cast or after a throw.

[Grip comparison](grip-directions.png): use the connected palm, not adjacent forearm, trim or tail pixels. Covered fists use an exposed idle palm of the same ancestry and gender. Turn directional thumbs toward the guard on upright weapons and reverse the second sword's turn. Preserve the lower supporting grip. The [Acid Kindled layer study](acid-coat.png) shows the original empty coat cut above and the backing from its own hem below. Laurewind uses its painted lining under the lead wrist. The production illustrations are unchanged.

Earlier studies: [first roster](roster.png), [Grimalkin, Lepus, Golem and Cast adjustments](adjustments.png), [Halfling mantle fringe](halfling-fringe.png).

The [fit measurements](../../../../../apps/web/src/marionette/fits.ts) refer to the registered positions of the [original illustrations](../../source/). Frost Kindled uses the coat to expose both fists. Harpy uses the painted hands below the wing sockets. Tailed outfits reuse the game's underpainting. The Golem carries its full stone rim and turns the blade-side fist under the shaft. Relative to the original artwork, Grimalkin's head sits five pixels lower and one back; Lepus's sits three higher and one forward.

### Regression checks

Use Node 24. Run `npx vitest run tests/marionette.test.ts` for all motion constraints and `npx playwright test tests/e2e/marionette.spec.ts --workers=1` for the rendered checks. The player catalog drives coverage. The browser tests check both facings, all ten resting loadouts, hilt transforms, full foreground fists, smaller rounded ranged silhouettes, covered-arm artifacts, and collar overlap at motion keys for Grimalkin and Lepus.

The wardrobe checks compare idle, dual thrust, axe hold, Cast, Punch and Throw in both facings, check the four fist plates for size, centering and connectivity, and sample each two-handed grip at 21 points. Review flags changes to the fitted idle, extra disconnected clusters including free fists, a moved lower axe wrist and enclosed wrist gaps. Review warns at 24 missing pixels shared by both game references. Inspect the motion as well: a hand touching only hair or equipment can still pass a whole-frame connectivity check. Hair and color permutations have not been exhaustively reviewed.

## Four pilots | earlier study

[Melee holds](four-melee.png): idle, sword, sword and shield, great axe. [Ranged holds](four-ranged.png): idle, bow, crossbow, firearm. Rows are Human, Dwarf, Orc and Elf at the same scale. The [Orc pilot](../../../../../apps/web/src/art/atlas/pose-orc.json) uses the feminine vest and copper crest, with the rear locks behind the vest. The [Elf](../../source/elf.png) uses the masculine light armor and jade crop. These outfits use their own registered idle art and [arm cuts](../../../../../apps/web/src/marionette/idle-arms.ts), not replacement bodies.

### Fit rules

- Start with the unarmed illustration. Check the resting hold first, then the swing. A brief overlap in motion is preferable to a permanent gap at rest.
- Keep the complete shaded fists for melee. For bows, crossbows and firearms, reduce the painted interior toward a round silhouette before restoring a continuous one-pixel rim. Do not shrink an already outlined fist.
- Place both hands on the weapon sockets. Preserve the idle fist orientation at rest and follow changes in the handle angle, including attachment edits and mirroring.
- Fit the shaft to the distance between the resting wrists before moving the arms. Keep the larger single blade at its original size. Hide the blade-side arm only when the hand alone makes a cleaner hold.

[Axe length](axe-length.png): previous hold, current hold, windup, contact. The Orc (top) adds nine columns of painted wood with a four-row drop and moves the lower socket by the same amount. Both arms remain visible. The near hand moves from (21, 67) to (22, 65); the far hand stays at (74, 68). The near elbow briefly shows below the shaft at contact. The Elf (bottom) keeps the shorter axe and its original hold. Human and Dwarf also keep the shorter axe.

Review in the [development workshop](http://127.0.0.1:4382/marionette.html). These are workshop fits only, not editor or GM Desk acceptance.

## Dwarf hands | earlier study

[Unarmed, axe and sword holds](dwarf-hands.png). Keep the original rounded fists and shading in front of the handle. The previous five-row mask cut off the edges. Both fists now use the full idle skin clusters, with no rotation at rest and only the change in hilt angle during movement. The resting axe preserves 68 near and 102 far skin pixels. The blade comparison and playback below predate this hand correction.

## Dane axe and sword | earlier grip

[Blade comparison](dane-axe.png): Human above, Dwarf below. Left to right: earlier double blade, single blade, windup, contact. [Playback](dane-axe.mp4): Human left, Dwarf right, both weapons at normal and reduced speed in both directions. Select the ancestry and `Great axe` in [Marionette](http://127.0.0.1:4382/marionette.html). The original game preview still uses the double blade.

The workshop keeps the larger curved blade on [gesture plate 17](../../../../../apps/web/src/art/atlas/gestures.txt), cutting the smaller blade back to the socket. The flatter hold puts the lower wrist at its unarmed position. Both the fist and foreground knuckles now use the weapon's grip position and rotation. The windup briefly overlaps the hairline. Review the hold separately from the moving frames.

The [Dwarf pilot](../../../../../apps/web/src/art/atlas/pose-dwarf.json) supplies the heavy armor, copper braids and forked beard. [Gauntlet boundaries](../../../../../apps/web/src/marionette/idle-arms.ts) use registered Dwarf body coordinates. The shoulder plates remain behind moving cuffs. The gripping hands come in front of the beard for two-handed holds. Both unarmed facings match the original pixels. Other Dwarf costumes are outside this trial.

## Earlier double-blade grip

[Idle, hold, windup and contact](axe-grip.png) | [Normal and slow playback in both directions](axe-grip.mp4). The unarmed Human is on the left. The lower elbow and wrist match idle at rest and stay within two native pixels of their shoulder-relative idle positions during the snapped swing. The blade-side fist sits on the shaft without a visible sleeve. The scarf overlaps the supporting shoulder. Bind pose retains the full rig.

The workshop repeats 17 columns of painted wood from [gesture plate 17](../../../../../apps/web/src/art/atlas/gestures.txt) with an eight-row drop to clear the face without scaling either hand or the axe head. The original plate is unchanged. The rounded elbow cut was discarded. The earlier proof below predates this grip.

## Initial idle arm proof

[Before and after at 3x and 1x](idle-arms.png) | [20-second motion comparison](idle-arms.mp4). Before is the rigid sleeve from `59c422fd`, not the live game. After uses the same Human outfit and clip times. The video slows the gestures for inspection, reverses the punch and slash, and ends with the axe joint overlay.

This workshop experiment uses the existing illustration directly, superseding the separate-parts brief below for these arms only. [Source](../../../../../apps/web/src/art/atlas/human.txt): tile 8 (zero-based), masculine scarf, 64 x 56, fitted to 62 x 44. [Cut boundaries](../../../../../apps/web/src/marionette/idle-arms.ts) follow each sleeve, cuff and fist. Adjacent pieces share painted edges under rotation. The game supplies the colors and trim. Outlines sit behind the assembly, and the original knuckles draw over the handles. No new art or edits to the master.

- The shoulder, elbow and hand slots on both sides now control separate pieces. The hands turn with the forearms. Other outfits still use the whole sleeve fallback.
- Rest matches the unarmed miniature pixel for pixel facing both ways. The punch keeps the original cuff and fist. The axe still crowds the belt at contact; Cast still has a closed fist. Review before adapting other costumes or ancestries.
- Verification: typecheck, 162 focused Vitest checks and three workshop Playwright tests. A separate scan with weapons hidden found no disconnected clusters at 41 snapped samples per clip across 15 clips. This does not cover in-game acceptance.

## Original workshop checkpoint

Run `npm start -- --host 127.0.0.1 --port 4382 --strictPort` and open [Marionette](http://127.0.0.1:4382/marionette.html). The standalone Vite entry is not in the production application. [Recorded comparison](human.mp4) (36 seconds) and [workshop view](workshop.png). Left: current miniature, idle frame and applicable game gestures during playback. Right: Human skeleton with fit references. Scrubbing affects the rig, not the game's real-time gesture timers. The original stays still for motions without a matching game gesture.

1. Inspect at 1x and 3x. The recording begins at native scale, shows the walking rig enlarged and compares A, B and C on the same slash. The later clips use B at half speed. Scaling is bounded by the available pane width.
2. Use Bind pose and Bones for registration. Drag a joint or change its parent-local coordinates. The near arm is mint, the other arm amber. Red squares are equipment sockets. Undo restores one drag. Motion targets are solved again when leaving the bind pose.
3. Hide `outfit` to inspect the leg rig or install independent torso, pelvis and leg plates. On the scarf, a hand PNG replaces the fist only. On other outfits it replaces the whole fallback sleeve. The head retains the original hair and dyes.
4. Part PNG sets the selected attachment. Pivot coordinates are offsets from its top left for new PNGs, adjustments to the registered pivot for defaults. Key PNG overrides the selected slot only for this motion's 52-64% contact interval in C. Use Export to download a versioned Human definition with embedded parts, appearance and order. Import restores it separately from character saves. Motion definitions remain project code.

## Prior rigid sleeve review

- A: fractional movement at inspection zoom reveals edge shimmer on tilted sleeves. B: preferred for now; snapped positions make the planted silhouette easier to inspect at 1x. C: clearer anticipation/contact contrast on the slash, but abrupt without the corrective drawings. No final treatment selected.
- Hands follow the solver, but one rigid sleeve cannot reproduce the elbow chain. A steep cast still has a fist. The shield can hide the torso in Block. The illustrated bow includes its string and projectile; the moving draw socket does not move that ink. Release and contact are local `marionette` events, not game effects. Throw removes the knife on release. No tactical path, live projectile, damage or impact integration.
- Walking uses a 16-pixel cycle in place. Contact cancellation is verified against synthetic travel, not a battlefield. The knee and foot joints alternate, while the original costume still contains both boots. The torso and legs need full overlapping illustrations before evaluating locomotion and defeat. This is not a completed modular skin.
- Checks: `npm run typecheck`; `npx vitest run tests/marionette.test.ts tests/arm-attachment.test.ts tests/appearance-compatibility.test.ts tests/appearance-masks.test.ts tests/pixel-art.test.ts tests/pixel-art-render.test.ts --maxWorkers=1` (162 passed); `npx playwright test tests/e2e/marionette.spec.ts --workers=1` (2 passed, including 1536 and 390 px). No release catalog, editor/GM acceptance or performance pass.

## Runtime decision

All candidates can play local assets offline. Editor availability and runtime redistribution are separate questions. No third-party runtime or art was incorporated.

| Option | Authoring and commercial use | Fit and cost for this trial |
| --- | --- | --- |
| [Spine](https://esotericsoftware.com/spine-runtimes-license) and [spine-pixi-v8](https://esotericsoftware.com/spine-pixi) | Licensed editor, redistribution conditions and restrictions on substitute editors. Match editor and runtime major/minor. | Excellent skins, slots, events and IK. Share skeleton data and atlas pages, but evaluation and drawing still scale with actors. Requires new exports and palette adapters. Pixi Canvas does not render slot objects. |
| [DragonBonesJS](https://github.com/DragonBones/DragonBonesJS) | MIT runtime with notice; verify the chosen editor separately. DragonBones exports, LoongBones suggested by maintainers. | Armatures, displays and Pixi adapter; needs format conversion, indexed color bridge and version testing. Armature updates and per-slot draws per instance. |
| [Spriter](https://brashmonkey.com/spriter-pro/) | Desktop authoring, SCON/SCML. Verify commercial editor terms and specific player rights before adoption; no clear license in the inspected [TypeScript player](https://github.com/flyover/spriter.ts). | Character maps, curves and events fit rigid parts. Older player would need maintenance, custom Canvas/Pixi binding and per-instance pose evaluation. |
| Plain TypeScript transforms | Local project data, no new engine license, dependencies or editor export. | Chosen. One short hierarchy and four bounded two-link solves per sample. Reuse indexed materials, select nearest-neighbor sampling and stepped overrides explicitly. A future [Pixi Sprite](https://pixijs.com/8.x/guides/components/scene-objects/sprite) can consume position, pivot, rotation and order without changing clips. |

These are engineering estimates, not crowd benchmarks. Mesh deformation is unnecessary. Pixel snapping and small-angle replacements need visual testing in any runtime. The 6/30/60 actor and device pacing study belongs after approval.

## Archived illustration brief (not used for the arm proof)

References: [approved C, row 3 left](../../../v2/assets/C-art.png), [Human original, outfit row 3 column 1](../../source/human.png), [production prompts](../../prompts.md), [pilot attacks](../pose-pilot/human/master.png), [accepted gallery](../../gallery.html#human). The original is a whole costume, not a source of cutout limbs. The old pilot redraws the scarf and arms together, so a moving arm changes the torso. The dedicated sleeve drawings contain a full bend, not separate elbow and hand illustrations.

> Illustrate only the masculine Human scarf adventurer below the approved head, facing three-quarter west. Match the C study's broad navy outline, three-tone clusters, short limbs, compact stance, teal coat, red scarf, small belt buckle and dark boots. Provide separate transparent, padded native-resolution components: collar and torso, belt and pelvis, near and far upper sleeves, forearms with bracers, relaxed and gripping fists, open casting palm, thighs, shins and boots. Draw through concealed joint overlaps by 3 native pixels. Give each arm its own perspective. Supply horizontal strike and raised-palm alternatives with identical pivots. No head, weapon, grid, labels or floor shadow. Keep the original key colors. Register to the exported Human bind pose, soles at row 90 in the 96-pixel cell.

ImageGen unavailable. Require untouched illustrated masters, reviewed indices and pivot registration before judging the dressed walk, joints or silhouette. Do not replace missing components with generated shapes or sliced sprites.