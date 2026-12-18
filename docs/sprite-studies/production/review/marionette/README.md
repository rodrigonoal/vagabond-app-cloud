# Project Marionette | Human 01

Technical prototype only. No artistic approval, catalog changes, gameplay wiring or migration. Use Node 24. The Human masculine crop, honey skin, teal scarf outfit and crimson trim are the saved look in [the Human pilot](../../../../../apps/web/src/art/atlas/pose-human.json). Keep the original game and compact gallery as controls.

## Workshop checkpoint

Run `npm start -- --host 127.0.0.1 --port 4382 --strictPort` and open [Marionette](http://127.0.0.1:4382/marionette.html). The standalone Vite entry is not in the production application. [Recorded comparison](human.mp4) (36 seconds) and [workshop view](workshop.png). Left: current miniature, idle frame and applicable game gestures during playback. Right: Human skeleton with fit references. Scrubbing affects the rig, not the game's real-time gesture timers. The original stays still for motions without a matching game gesture.

1. Inspect at 1x and 3x. The recording begins at native scale, shows the walking rig enlarged and compares A, B and C on the same slash. The later clips use B at half speed. Scaling is bounded by the available pane width.
2. Use Bind pose and Bones for registration. Drag a joint or change its parent-local coordinates. The near arm is mint, the other arm amber. Red squares are equipment sockets. Undo restores one drag. Motion targets are solved again when leaving the bind pose.
3. The original whole costume is a locked fit reference with the game's equipment masks. Hide `outfit` to inspect the leg rig or install independent torso, pelvis and leg plates. The temporary `hand` and `offHand` use the existing approved sleeve plates, not new articulated artwork. A hand PNG replaces the whole fallback sleeve; supply shoulder and elbow art separately. The head is the isolated original with current hair and dyes.
4. Part PNG sets the selected attachment. Pivot coordinates are offsets from its top left for new PNGs, adjustments to the registered pivot for defaults. Key PNG overrides the selected slot only for this motion's 52-64% contact interval in C. Use Export to download a versioned Human definition with embedded parts, appearance and order. Import restores it separately from character saves. Motion definitions remain project code.

## Visual review: revise

- A: fractional movement at inspection zoom reveals edge shimmer on tilted sleeves. B: preferred for now; snapped positions make the planted silhouette easier to inspect at 1x. C: clearer anticipation/contact contrast on the slash, but abrupt without the corrective drawings. No final treatment selected.
- Hands follow the solver, but one rigid sleeve cannot reproduce the elbow chain. A steep cast still has a fist. The shield can hide the torso in Block. The illustrated bow includes its string and projectile; the moving draw socket does not move that ink. Release and contact are local `marionette` events, not game effects. Throw removes the knife on release. No tactical path, live projectile, damage or impact integration.
- Walking uses a 16-pixel cycle in place. Contact cancellation is verified against synthetic travel, not a battlefield. The knee and foot joints alternate, while the original costume still contains both boots. The torso and legs need full overlapping illustrations before evaluating locomotion and defeat. This is not a completed modular skin.
- Checks: `npm run typecheck`; `npx vitest run tests/marionette.test.ts tests/arm-attachment.test.ts tests/appearance-compatibility.test.ts tests/appearance-masks.test.ts tests/pixel-art.test.ts tests/pixel-art-render.test.ts --maxWorkers=1` (162 passed); `npx playwright test tests/e2e/marionette.spec.ts --workers=1` (2 passed, including 1536 and 390 px). No release catalog, editor/GM acceptance or performance pass.
- Next milestone: commission the Human-only parts below, validate their native masks and pivots, then repeat these clips in both facings at normal scale and enlarged. Do not start a second skeleton until the Human receives visual approval.

## Runtime decision

All candidates can play local assets offline. Editor availability and runtime redistribution are separate questions. No third-party runtime or art was incorporated.

| Option | Authoring and commercial use | Fit and cost for this trial |
| --- | --- | --- |
| [Spine](https://esotericsoftware.com/spine-runtimes-license) and [spine-pixi-v8](https://esotericsoftware.com/spine-pixi) | Licensed editor, redistribution conditions and restrictions on substitute editors. Match editor and runtime major/minor. | Excellent skins, slots, events and IK. Share skeleton data and atlas pages, but evaluation and drawing still scale with actors. Requires new exports and palette adapters. Pixi Canvas does not render slot objects. |
| [DragonBonesJS](https://github.com/DragonBones/DragonBonesJS) | MIT runtime with notice; verify the chosen editor separately. DragonBones exports, LoongBones suggested by maintainers. | Armatures, displays and Pixi adapter; needs format conversion, indexed color bridge and version testing. Armature updates and per-slot draws per instance. |
| [Spriter](https://brashmonkey.com/spriter-pro/) | Desktop authoring, SCON/SCML. Verify commercial editor terms and specific player rights before adoption; no clear license in the inspected [TypeScript player](https://github.com/flyover/spriter.ts). | Character maps, curves and events fit rigid parts. Older player would need maintenance, custom Canvas/Pixi binding and per-instance pose evaluation. |
| Plain TypeScript transforms | Local project data, no new engine license, dependencies or editor export. | Chosen. One short hierarchy and four bounded two-link solves per sample. Reuse indexed materials, select nearest-neighbor sampling and stepped overrides explicitly. A future [Pixi Sprite](https://pixijs.com/8.x/guides/components/scene-objects/sprite) can consume position, pivot, rotation and order without changing clips. |

These are engineering estimates, not crowd benchmarks. Mesh deformation is unnecessary. Pixel snapping and small-angle replacements need visual testing in any runtime. The 6/30/60 actor and device pacing study belongs after approval.

## Human art brief (not generated)

References: [approved C, row 3 left](../../../v2/assets/C-art.png), [Human original, outfit row 3 column 1](../../source/human.png), [production prompts](../../prompts.md), [pilot attacks](../pose-pilot/human/master.png), [accepted gallery](../../gallery.html#human). The original is a whole costume, not a source of cutout limbs. The old pilot redraws the scarf and arms together, so a moving arm changes the torso. The dedicated sleeve drawings contain a full bend, not separate elbow and hand illustrations.

> Illustrate only the masculine Human scarf adventurer below the approved head, facing three-quarter west. Match the C study's broad navy outline, three-tone clusters, short limbs, compact stance, teal coat, red scarf, small belt buckle and dark boots. Provide separate transparent, padded native-resolution components: collar and torso, belt and pelvis, near and far upper sleeves, forearms with bracers, relaxed and gripping fists, open casting palm, thighs, shins and boots. Draw through concealed joint overlaps by 3 native pixels. Give each arm its own perspective. Supply horizontal strike and raised-palm alternatives with identical pivots. No head, weapon, grid, labels or floor shadow. Keep the original key colors. Register to the exported Human bind pose, soles at row 90 in the 96-pixel cell.

ImageGen unavailable. Require untouched illustrated masters, reviewed indices and pivot registration before judging the dressed walk, joints or silhouette. Do not replace missing components with generated shapes or sliced sprites.