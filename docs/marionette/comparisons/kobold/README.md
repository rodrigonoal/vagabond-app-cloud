# Kobold mannequin study

## Anatomy and stance

The blind choices were [column three](feminine-west-blind.png) and [column two](masculine-west-blind.png) in both directions. Each was short-standard at 0.92 shoulder scale. The [feminine fit](feminine-fit-west.png) and [masculine fit](masculine-fit-west.png) include independent adjustments for skull and chin projection, the original vest contacts, the grounded stance, the muzzle and the tail. Compare the [feminine parts](feminine-source-parts-3x.png) and [masculine parts](masculine-source-parts-3x.png) before fitting hair or horns.

| Native measurement | Feminine with fins | Masculine with horns |
|---|---|---|
| Estimated crown, skull center X and width | 20, 39, 34 | 20, 43, 38 |
| Chin edge | 29.5, 57 | 30.5, 60 |
| Iris center | 41.17, 39.11 | 44.87, 39.13 |
| Shoulder span at height from top | 27 at 60 | 29 at 61 |
| Palm centers | 27.55, 66.35 and 66.14, 68.39 | 26.17, 71.68 and 68.91, 71.63 |
| Sole centers | 29.5, 92 and 61, 91 | 31.5, 92 and 65, 92 |
| Muzzle root and tip | 27, 43 to 14.5, 43.5 | 26, 39 to 13.5, 39 |
| First exposed tail and tip | 66.5, 73.5 to 71.5, 51.5 | 71.5, 78.5 to 73, 53.5 |

The skull centers have approximately 3 px of uncertainty. The hidden tail insertion is inferred. The first link starts at the pelvis and carries the exposed curl. All four links maintain length as the tail follows the body. The [original female stance](feminine-reference-stance.json) retains the high rear boot. The [fitted guard](feminine-study.json) plants it. In the [male guard](masculine-study.json) a hip scale of 0.94 left the far ankle unreachable in six actions. Of 0.94, 0.97, 1, 1.04, 1.08, 1.12 and 1.16, the first fully reachable scale was 1.04. The arm ratio of 0.96 allows a lower draw with both hands attached.

## Bow trials

The first bow obscured up to 24 and 18 snout pixels with its upper limb. Lowering the hands brought the glove into the boot. See [the lower grip](low-equipment-west.png). Raising the hand kept that contact clear, but [the next bow](before-sequence.webm) still crossed the boot after release. At 19.215 px the short bow lengthened by 0.184 px. Limit the draw to 17.85 px from a 9 px brace. Both limbs now retain 16 px of wood including the rigid portion of the riser. The two halves of the string stay at 10.5 px.

The [final reel](sequence.webm) plays the approach, pickup and return in both facings, then 144 frames of the bow at 24 fps. Compare [west](equipment-west.png) and [east](equipment-east.png) with [the first west](before-equipment-west.png) and [east](before-equipment-east.png) equipment boards.

| After release | West | East |
|---|---|---|
| First relaxed string | [408 before](before-408.png) / [after](after-408.png) | [480 before](before-480.png) / [after](after-480.png) |
| Return | [431 before](before-431.png) / [after](after-431.png) | [503 before](before-503.png) / [after](after-503.png) |

In 201 samples per body the lower limb cleared the boot by at least 2.01 and 1.40 px. The video review found margins of 1.99 and 1.39 px at the reviewed samples. The [feminine mask report](feminine-bow.json) and [masculine report](masculine-bow.json) show no coverage of head or snout pixel centers by the upper limb or string. The smallest measured gap to the full head was 0.723 px near the male jaw. Recheck with the final outline. Run `node scripts/marionette/bow-clearance.mjs kobold` with the studio running. This test translates the source masks with the skull in screen space.

The sword passes in front of the snout at frames 127–130 and 307–310 without obscuring the iris. Preserve this order. The original scarf hides the far female palm. Heavy armor, sword and shield put four shield pixels one row below the floor in each original. All four civilian outfits matched the archive. This is a mannequin review only.
