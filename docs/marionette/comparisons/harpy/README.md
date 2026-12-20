# Harpy construction review

The [frozen female](../../originals/harpy-feminine.png) and [male](../../originals/harpy-masculine.png) portraits use a 120 by 120 carrier. The original 96 px core starts at (12,24). Subtract that margin before comparing with the rig. The core ground is y92. The four isolated outfit checks for each variant matched the core in both directions. The review used the folded arms in harpy-poses.json, the five flight positions in harpy-beats.json and the recovery plate. Retired flight layers with additional fists were excluded.

| Landmark | Female | Male |
| --- | --- | --- |
| Source and folded wing | [Measurements](feminine-source.json), [plates](feminine-source-folded.png) | [Measurements](masculine-source.json), [plates](masculine-source-folded.png) |
| Head | [Sweep](feminine-source-clean.png) | [Tuft](masculine-source-clean.png) |
| Iris center | 41.61, 43.06 | 41.39, 42.61 |
| Estimated crown, chin and width | 17, 52, 36 | 16, 52, 37 |
| Fitted overlays | [West](feminine-fit-west.png), [east](feminine-fit-east.png) | [West](masculine-fit-west.png), [east](masculine-fit-east.png) |
| Guide | [Slender wing](../../guides/harpy-feminine.svg) | [Standard wing](../../guides/harpy-masculine.svg) |

The [first comparison](54820659/) favored column 2 female and column 1 male, spans 0.88 and 1.00. The wings extended past the ground reference. After moving the sockets and folding the fan the next blind choices were 3 female and 1 male, spans 0.67 and 0.75. Both were 0.62 px from the registered shoulders. The two vests use the same paired wing plates. Both guides therefore use the measured 22 px span at (34,55) and (56,55). The hidden skull remains an estimate under the hair. A shorter 0.95 arm could not keep the staff planted at full extension. The unit arm reached it without moving the feet.

The palms register at (31.69,68.81) and (59.12,68.12). Talons meet the floor at (32.5,92) and (58.5,92). The wing has one arm, a wrist with a grip and a separate fan hinge. The extra feather controls and inward rotation on takeoff cannot be described by a shoulder costume on a biped. The grounded tool poses in [west](equipment-west.png) and [east](equipment-east.png) compare armor against the same unarmored skeleton. The 14 px support interval keeps the glove volumes separated by 0.95 px in the male guide and 1.47 px in the female guide.

## Motion

The [reel](sequence.webm) shows 7.5 seconds of approach, grip, slash, recovery and release per facing, then 3 seconds of flight per facing. Each calibrated body is adjacent to its shared wing control. The original [female](feminine-source-flight.png) and [male](masculine-source-flight.png) wings occupy the combined range x−9 to 104 and y−18 to 91. The fitted tip sockets sweep x−8.8 to 104.62 and y−15.08 to 88.58. These bounds describe joints. Profile art and outlines still need a separate pixel and clipping check.

The free fan now stays outside the torso during the sword action. The leading fan retracts before the stop. In flight, shoulder rotation precedes the wrist and primaries. Both grips release, the legs draw together and the toes curl. Landing restores the exact rest targets. The old 130 px minimum glide assertion exceeded the 120 px carrier. Tests now compare against the measured flight extremes, the glide and the landed sockets.

| Defect | West | East |
| --- | --- | --- |
| Hilt overlaps the leading feathers on braking | [Before](before-61.png) / [after](after-61.png) | [Before](before-241.png) / [after](after-241.png) |
| Flat talons in suspension | [Before](before-395.png) / [after](after-395.png) | [Before](before-467.png) / [after](after-467.png) |
| Foot spacing during glide | [Before](before-410.png) / [after](after-410.png) | [Before](before-482.png) / [after](after-482.png) |

## Reproduce with Vite running

```sh
node scripts/marionette/compare.mjs harpy
node scripts/marionette/family-fit.mjs harpy
node scripts/marionette/equipment.mjs harpy
node scripts/marionette/reel.mjs harpy
```

The last command records the clip again. Browser captures show the [female upstroke](../../evidence/wing-feminine-west-0.47.png) and the [male glide](../../evidence/wing-masculine-east-0.72.png) with an imported sleeve. Browser coverage imports both projects and matching sleeve, glove and weapon sets. It rejects the other variant's guide, checks flight in each facing and compares the restored equipment image. The follow-up review accepted the mannequin proportions, clearance at the rack and claw recovery in both directions. The innermost gliding feathers remain hard to distinguish. The grip reappears abruptly on landing. Check both again with illustrated wings, talons and clothing. In-game inventory transitions remain open.
