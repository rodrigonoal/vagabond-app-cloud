# Flame Kindled construction study

The [source record](measurements.md) describes the unlabelled comparisons and identifies the original vest row. Both skeletons use the tied silhouette. The [female source stance](feminine-reference-stance.json) retains the one-pixel lift of the rear foot. The default stance lowers it to the floor.

| Profile | Project | Registration | Guide | Height to crown | Shoulder span |
|---|---|---|---|---:|---:|
| Slender | [Female](feminine-study.json) | [West](feminine-fit-west.png) and [east](feminine-fit-east.png) | [SVG](../../guides/flame-kindled-feminine.svg) | 74 | 31 |
| Standard | [Male](masculine-study.json) | [West](masculine-fit-west.png) and [east](masculine-fit-east.png) | [SVG](../../guides/flame-kindled-masculine.svg) | 71 | 34 |

The [29-second study](sequence.webm) pairs each calibrated figure with its parent. At 24 fps the first 360 frames cover approach, pickup and return in both directions. The remaining 336 show a turn and two passes each with the staff and bow. See the [west](equipment-west.png) and [east](equipment-east.png) tool boards and [spacing](equipment.json).

## Motion checks

- Each flame has a fixed root, a bend and a tip. The radius at each point is estimated. A previous head transform drives the bend, including across walk and sword transitions. A second oscillation reaches the tip later. Scrubbing uses the same sampling path as playback. Rest and restraint freeze both links.
- Across 601 samples of the turn, the maximum tip displacement from the same flicker without lag measured 5.06 px and 4.84 px respectively. Across the 7.5-second sequence the largest step between samples was 0.65 px and 0.62 px. The female tip envelope can exceed the old upper crop. The guide uses the expanded bounds.
- The initial male staff position failed the left grip in 23 of 101 samples. A lower grip leaves 46 px of shaft above the hand. The gem perimeter clears the measured rear hair boundary by at least 1.97 px and 2.13 px. This is a conservative horizontal test against the hair at rest. The shaft itself can overlap a silhouette.
- With a 23 px drop from grip to rim, the shield initially touched the ground on the male. Raising the guard for low shoulders leaves at least 2.27 px and 5.22 px below the rim. Removing the extra male wrist lift restored more than 4 px of elbow separation in the walking projection. A shallower transfer step clears the low glove.

## First review and corrections

The first recording placed the male bow across the boot by up to 5.01 px and the female string over the front lock. The 21 px string now clears both soles. The [female](feminine-bow.json) and [male](masculine-bow.json) reports compare the standard and compact bows with the isolated tied head at 201 phases. The closest wood margins are 4.49 and 1.38 px. String and wood cover zero sampled head pixels. The projection translates the original head with its socket. Final moving hair and headgear will need another check.

The male rear flame initially merged into its bend in 15 of 96 turn frames. The source retains the 15 px band estimate. The control radius is capped 1.5 px short of the end of the last link to preserve the tip. Revised knee poles increase the female rear ankle to knee separation during the sword action from 0.81 to 3.28 px. The crouch maintains 2.31 px or more.

## Second review

The same frames from the first and revised recordings preserve the parent figures and camera scale. Frame numbers start at zero. Measurements use the guide's native pixel units.

| Frame | Before | After | Second inspection |
|---|---|---|---|
| 128 and mirrored 308 | [Strike](before-128.png) | [Strike](after-128.png) | Female rear knee sits 4.79 px above the ankle here. The full sequence minimum is 2.33 px. |
| 427 | [Turn](before-427.png) | [Turn](after-427.png) | Rear male tip moves from 1.39 px inside the bend to 1.65 px beyond it. |
| 519 and mirrored 639 | [Bow](before-519.png) | [Bow](after-519.png) | Closest approach to the boot over the full bow action is 2.43 px for the female and 2.78 px for the male. |

All 696 frames fit the wide recording. At frames 548 and 668 a fixed 96 px crop would cut the male crest by 0.24 px. Keep expanded guide bounds when attaching painted parts. The equipment panels include pauldrons and omit a separate helmet. This review covers the construction volumes only.

Run `node scripts/marionette/verify-families.mjs flame-kindled` with Vite open. The crest, contact and gear checks are in `tests/marionette-body.test.ts`. Studio import and reverse seeking are exercised in `tests/e2e/marionette-posing.spec.ts`. Final flame textures, other hair variants, helmet occlusion and gameplay integration are open.
