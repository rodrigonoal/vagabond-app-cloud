# Centaur construction review

The native portraits are 96 by 120 with their root at (48,116). The measurements use (48,92), excluding 24 px of headroom. The vest, coat, robe and mantle matched the [archive](../../originals/index.json) in both directions. The original shows a lifted step. Use the separate trot project to compare it with the four-foot stance used to take the sword.

| Control | Female | Male |
| --- | --- | --- |
| Source and layers | [Measurements](feminine-source.json), [horse](feminine-source-horse.png), [hooves](feminine-source-feet.png) | [Measurements](masculine-source.json), [horse](masculine-source-horse.png), [hooves](masculine-source-feet.png) |
| Crop iris | 32, 33 | 33, 31.5 |
| Estimated crown, chin, width | 13, 43, 28 | 14, 44, 29 |
| Shoulder height and span | y47, 19 | y49, 23 |
| Near and far palm centers | 16.81, 57.57 and 42.78, 56.59 | 16.08, 58.92 and 47.22, 59.13 |
| Front pair at ground | x15 and 29.5 | x19 and 35.5 |
| Rear pair at ground | x49 and 67 | x49 and 68 |
| Source posture and guard | [Trot](feminine-trot.json), [guard](feminine-study.json) | [Trot](masculine-trot.json), [guard](masculine-study.json) |
| Overlays | [West](feminine-fit-west.png), [east](feminine-fit-east.png) | [West](masculine-fit-west.png), [east](masculine-fit-east.png) |

In the [first blind comparison](original-widths/) the preferred columns were 3 female and 2 male. The croup at x79 lay inside the illustrated tail. The second comparison moved it to x59 and raised the tail into an arch. Column 3 won both blind comparisons in the second round. The female 0.61 ratio matched the measured span. Column 2 male at 0.74 matched the 23 px shoulders better after fitting the hands. The female shoulder center uses the common chest axis, one pixel to the right of the inferred center. Croup height, skull bounds, knee positions and depth remain estimates.

The upper body shares the biped chains. Four contacts, a rigid horizontal back and a hind stifle ahead of each hock require a separate graph. The fore carpus bends forward. The tail has distinct root, arch, fall and tip controls. The measured horizontal span between outer hoof centers is 52 px female and 49 px male. The original front and rear far hooves lift in the reference project. Only that project uses the extra knee pole. The neutral guard plants all four. The attack lowers the withers relative to the croup before the blade extends, then returns the weight on recovery.

## Motion and equipment

The [reel](sequence.webm) shows 7.5 seconds per facing, with a shared control beside each fitted body. The first motion trial placed the palm inside the empty stand during extension and brought the two front hoof centers within 2 px. Steps now follow the measured supports with 5 px of travel per half cycle. The sword arm rises during the transfer of weight. The [west](equipment-west.png) and [east](equipment-east.png) comparisons also show the inclined staff planted between the pairs of legs.

| Moment | West | East |
| --- | --- | --- |
| Fore step | [Before](before-26.png) / [after](after-26.png) | [Before](before-206.png) / [after](after-206.png) |
| Hind step | [Before](before-37.png) / [after](after-37.png) | [Before](before-217.png) / [after](after-217.png) |
| Last stride | [Before](before-48.png) / [after](after-48.png) | [Before](before-228.png) / [after](after-228.png) |
| Braking | [Before](before-60.png) / [after](after-60.png) | [Before](before-240.png) / [after](after-240.png) |
| Recovery | [Before](before-144.png) / [after](after-144.png) | [Before](before-324.png) / [after](after-324.png) |

The independent review accepted the mannequin in both directions. The palm now clears the stand by 3.89 px female and 3.54 px male at frames 144 and 324. The female fore hooves have about 0.71 px of clearance in motion. The male staff clearance is about 0.6 px. Recheck both at actual scale with illustrated outlines.

## Reproduce with Vite running

```sh
node scripts/marionette/compare.mjs centaur
node scripts/marionette/family-fit.mjs centaur
node scripts/marionette/equipment.mjs centaur
node scripts/marionette/reel.mjs centaur
```

The last command records the clip again. Browser captures show the [trot](../../evidence/centaur-masculine-trot.png), [brace](../../evidence/centaur-feminine-brace-west.png), [inclined staff](../../evidence/centaur-masculine-staff-east.png) and [casting](../../evidence/centaur-feminine-cast-east.png). In the posing room select the fitted profile and Rest before importing the trot project. Reset profile restores the four planted contacts.
