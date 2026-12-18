# Project Marionette | Human 01

Technical prototype only. No artistic approval, catalog changes, gameplay wiring or migration. Use Node 24. The Human masculine crop, honey skin, teal scarf outfit and crimson trim are the saved look in [the Human pilot](../../../../../apps/web/src/art/atlas/pose-human.json). Keep the original game and compact gallery as controls.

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

References: [approved C, row 3 left](../../../../v2/assets/C-art.png), [Human original, outfit row 3 column 1](../../source/human.png), [production prompts](../../prompts.md), [pilot attacks](../pose-pilot/human/master.png), [accepted gallery](../../gallery.html#human). The original is a whole costume, not a source of cutout limbs. The old pilot redraws the scarf and arms together, so a moving arm changes the torso. The dedicated sleeve drawings contain a full bend, not separate elbow and hand illustrations.

> Illustrate only the masculine Human scarf adventurer below the approved head, facing three-quarter west. Match the C study's broad navy outline, three-tone clusters, short limbs, compact stance, teal coat, red scarf, small belt buckle and dark boots. Provide separate transparent, padded native-resolution components: collar and torso, belt and pelvis, near and far upper sleeves, forearms with bracers, relaxed and gripping fists, open casting palm, thighs, shins and boots. Draw through concealed joint overlaps by 3 native pixels. Give each arm its own perspective. Supply horizontal strike and raised-palm alternatives with identical pivots. No head, weapon, grid, labels or floor shadow. Keep the original key colors. Register to the exported Human bind pose, soles at row 90 in the 96-pixel cell.

ImageGen unavailable. Require untouched illustrated masters, reviewed indices and pivot registration before judging the dressed walk, joints or silhouette. Do not replace missing components with generated shapes or sliced sprites.