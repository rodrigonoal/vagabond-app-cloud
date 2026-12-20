# Draken mannequin study

## Parent choice and source evidence

The [female](feminine-west-blind.png) and [male](masculine-west-blind.png) width trials favored columns 1 and 3. Both represent 1.08 of standard. In the first blind parent comparison the reviewer chose column 2 for both. The [female key](feminine-key.json) identifies standard and the [male key](masculine-key.json) broad. The original palms changed the decision. At the preferred blind width the rear palms missed by 8.87 and 6.08 native pixels. With the reference underlay the smaller chest and folded elbows fit more closely. The final choice is standard for both with separate shoulder lines and neck offsets.

| Measurement in native pixels | [Female source](feminine-source.json) | [Male source](masculine-source.json) |
|---|---|---|
| Crown height from floor | 77 | 76 |
| Skull width | 36 | 37 |
| Shoulder line from left to right | (30,55) to (57,55) | (30,59) to (59,59) |
| Neck X and skull center X | 44 and 44 | 45 and 44 |
| Sole centers at current reference | (28,92) and (54,90) | (31,92) and (65,92) |
| Horns and hair | curved and ringlets | forked and sweep |
| Tail | absent | spined |

Source positions have their origin in the upper left and the floor at Y 92. [Female](feminine-source-feet.png) and [male](masculine-source-feet.png) sole centers use the last continuous band above the claws. The [reference project](feminine-reference-stance.json) retains the raised boot. The guards in the [female](feminine-study.json) and [male](masculine-study.json) projects ground both boots. Compare the [female west](feminine-fit-west.png), [female east](feminine-fit-east.png), [male west](masculine-fit-west.png) and [male east](masculine-fit-east.png) fitting passes.

The original catalog listed muzzle, horns and tail as candidates. These drawings have cheek scales and a fang on a humanoid face. The flat soles give no evidence of an additional hock. The fitted projects omit both muzzle and hock. The tail checkbox on either body uses a seven-link axis from the corresponding spined variant. Compare the [female](feminine-source-tails.png) and [male](masculine-source-tails.png) cuts. The female opens with the tail hidden.

## Horn and weapon trials

| Source | Alternative standard-slot imports | Comparison | Clearances |
|---|---|---|---|
| [Female horns](feminine-source-horns.png) | [Ram](feminine-horns-ram.json), [forked](feminine-horns-forked.json) | [West and east](feminine-horns.png) | [Results](feminine-horns.json) |
| [Male horns](masculine-source-horns.png) | [Curved](masculine-horns-curved.json), [ram](masculine-horns-ram.json) | [West and east](masculine-horns.png) | [Results](masculine-horns.json) |

In the [first recording](before-sequence.webm) the far horn began at its first exposed pigment, leaving a gap of about 7 and 8.5 px above the two skulls. The [revised recording](sequence.webm) keeps the measured contour and extends the hidden root inside the skull. The fork follows the main joint through yaw. The shaft no longer covers the ear. Its inclination follows the selected horn envelope. For example, the female gem moves from X 82.45 for curved to 85.86 for ram while the ferrule stays at X 65. At that pose the reviewer measured 1.36 px to the outer ram contour.

The swept checks sample 201 phases of sword, bow and staff on all six projects. They translate head pixels with the skull. Using an enclosing radius of five pixels, the smallest gem clearance to isolated pigment was 2.36 px. The shaft has at least 4.91 px. The bowstring, upper limb, blade, guard and glove all leave more than six pixels to the isolated horn, skin, iris and fang colors. The full head includes hair and outlines. The second counter reports the largest number of covered pixel centers per segment. Equipment deliberately passes in front of locks. Verify that layer order with the illustrated bindings. The [west](equipment-west.png) and [east](equipment-east.png) boards also compare armor without moving the palms.

## Motion review

The recording contains 696 frames over 29 seconds. Both walks and strikes precede a turn. Staff and bow follow in each direction. The revised rear knee stays 2.53 px above the female ankle during the strike, up from 0.42 px. The minimum hand-to-boot gaps during approach and strike are 2.06 and 1.07 px.

| Motion | First pass | Revision |
|---|---|---|
| Horn roots | [0](before-0.png), [180](before-180.png) | [0](after-0.png), [180](after-180.png) |
| First step | [22](before-22.png), [202](before-202.png) | [22](after-22.png), [202](after-202.png) |
| Guard | [128](before-128.png), [308](before-308.png) | [128](after-128.png), [308](after-308.png) |
| Strike | [136](before-136.png), [316](before-316.png) | [136](after-136.png), [316](after-316.png) |
| Return | [153](before-153.png), [333](before-333.png) | [153](after-153.png), [333](after-333.png) |
| Two phases of the turn | [382](before-382.png), [432](before-432.png) | [382](after-382.png), [432](after-432.png) |
| Planted staff | [456](before-456.png), [576](before-576.png) | [456](after-456.png), [576](after-576.png) |
| Cast | [495](before-495.png), [615](before-615.png) | [495](after-495.png), [615](after-615.png) |
| Draw | [537](before-537.png), [657](before-657.png) | [537](after-537.png), [657](after-657.png) |
| Release | [554](before-554.png), [674](before-674.png) | [554](after-554.png), [674](after-674.png) |

With Vite running, use `node scripts/marionette/verify-families.mjs draken` and `node scripts/marionette/verify-reels.mjs`. These studies cover unpainted controls. Final illustrated hair, hands, outfits and gear still need visual review.
