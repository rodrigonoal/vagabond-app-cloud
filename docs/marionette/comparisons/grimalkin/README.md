# Grimalkin mannequin study

## Parent selection

The original catalog proposed short slender and short standard. In the first blind width sweep the reviewer chose column 2 for the [female](feminine-west-blind.png) and 1 for the [male](masculine-west-blind.png), or 0.90 in both. The first unlabeled comparison of the two short parents favored short standard on both sides. Isolating the skull showed why neither parent was a good match. The crowns are 83 and 82 px above ground, versus 67.86 and 72.21 px for the short parents. Both arms and legs still need to reach their registered contacts when the head is scaled independently.

The expanded comparison added two full-height parents. Its key had already been visible, so only the first two trials were fully blind. Read each panel from top to bottom through rest, crouch, step and staff. Only the neutral frame has an authored reference.

| Source | Unlabeled comparison | Neutral overlay | Selected column |
|---|---|---|---|
| Female | [West](feminine-west-parents.png), [east](feminine-east-parents.png) | [West](feminine-west-parents-overlay.png), [east](feminine-east-parents-overlay.png) | 2, slender |
| Male | [West](masculine-west-parents.png), [east](masculine-east-parents.png) | [West](masculine-west-parents-overlay.png), [east](masculine-east-parents-overlay.png) | 2, standard |

The [female](feminine-fit-west.png) and [male](masculine-fit-west.png) fit sweeps adjust one group of measurements per column. The inventory retains the original hypothesis. The comparison keys preserve the tested alternatives. Reimport the [female project](feminine-study.json) under slender and the [male project](masculine-study.json) under standard.

## Landmarks and attachments

| Native measurement | [Female sweep](feminine-source.json) | [Male tips](masculine-source.json) |
|---|---|---|
| Estimated skull without ears | 41 × 40 | 42 × 41 |
| Eye | 43.56, 34.41 | 45.39, 33.80 |
| Nose | 30.75, 40.13 | 30, 40.17 |
| Shoulder height from top and span | 54 and 31 | 57 and 34 |
| Near and far hands | 24.88, 64.83 and 68.57, 66.15 | 24.70, 73.95 and 74.68, 73.92 |
| Sole centers | 38, 92 and 53, 89 | 32, 92 and 66.5, 92 |
| Components | [Ears](feminine-source-ears-3x.png), [tail](feminine-source-tail-3x.png), [feet](feminine-source-feet-3x.png) | [Ears](masculine-source-ears-3x.png), [tail](masculine-source-tail-3x.png), [feet](masculine-source-feet-3x.png) |

The [female reference stance](feminine-reference-stance.json) preserves the 3 px offset of the entire back sole. The other three outfits have a 2 px offset. A second joint at the heel would misrepresent this pose. The planted guard lowers that boot while keeping the two centers 15 px apart. The male reference has both feet planted. The two ear roots and the line through the curled tail are estimates. Seven links connect each curl to the pelvis, with individual radii around the turn. The nose center sits inside the skull width. The upper bow limb still needs to clear the full head outline. The source review matched 16 civilian composites to the frozen archive and checked 42 equipment pairs for clipping and mirroring.

## Motion review

Compare the [first pass](before-sequence.webm) and the [revision](sequence.webm). Each opens with 552 frames with the approach and strike in both directions, a crouch and rise on each side, and a turn. In the first pass the near arm stayed attached but the rear female knee sank 0.76 px below the ankle. One trial redirected the bend too far and moved the knee 1.51 px per sample at 120 Hz during the first step. The final pole preserves the ground contacts and moves the knee smoothly into the stride.

The original curl jumped up to 5.08 px when sway switched on at the start of an action. Blending sway through the support transfers brought the largest tip movement over the 180-frame sequence below 0.87 px on both bodies. The same change applies to the [kobold recording](../kobold/sequence.webm). Compare the [west](equipment-west.png) and [east](equipment-east.png) equipment boards. In the original pass the male walking hand cleared the boot by 1.11 px, the sword passed the female ear by 1.41 px and the string passed the muzzle by 2.26 px. Recheck those margins with the final artwork.

| Motion | First pass | Revision |
|---|---|---|
| First step | [26](before-26.png), [27](before-27.png) | [26](after-26.png), [27](after-27.png) |
| Return to guard | [81](before-81.png), [82](before-82.png) | [81](after-81.png), [82](after-82.png) |
| Sword pickup | [93](before-93.png), [94](before-94.png) | [93](after-93.png), [94](after-94.png) |
| Return after strike | [169](before-169.png), [170](before-170.png) | [169](after-169.png), [170](after-170.png) |
| Crouch west and east | [384](before-384.png), [528](before-528.png) | [384](after-384.png), [528](after-528.png) |
| Turn | [431](before-431.png), [475](before-475.png) | [431](after-431.png), [475](after-475.png) |

At the four cuts, the largest tip movement in the revised recording was 0.27 px. The minimum vertical distance from rear knee to ankle during the female crouch is 1.27 px. The front knee stays 1.78 px above its ankle. Both contacts hold their ground positions. The [initial guard](before-feminine-study.json) and [original fit](before-feminine-fit-west.png) preserve the earlier bend for comparison.

## Bow clearance

The [female mask check](feminine-bow.json) found up to 21 pixels of head coverage by the standard bow and 17 by the string. The [male mask check](masculine-bow.json) found nine and six. Testing only the muzzle missed these collisions. The revised 29-second reel adds the bow from frame 552 to 695. The taller bodies hold the short bow higher than the kobold. The nock is 12 px below shoulder height before the draw, subject to boot clearance. A first trial at 10 px left less than one pixel of margin against the head.

| Moment | West | East |
|---|---|---|
| Guard | [552](after-552.png) | [624](after-624.png) |
| Full draw | [594](after-594.png) | [666](after-666.png) |
| Arrow in flight | [600](after-600.png) | [672](after-672.png) |
| Closest male outline | [608](after-608.png) | [680](after-680.png) |
| Closest female outline | [613](after-613.png) | [685](after-685.png) |

In 201 samples per body the upper limb cleared the full head by at least 2.71 and 2.57 px. Each string half measured 10.5 px at the full 17.85 px pull. The two palms nearly touch at brace height. The male glove proxy envelopes overlap by about 0.06 px at rest. Review the illustrated hand silhouettes in the initial guard before accepting equipment.

Run `node scripts/marionette/verify-families.mjs grimalkin` with Vite running to reproduce the comparisons. The thin ear controls and rounded muzzle still require illustrated silhouettes.
