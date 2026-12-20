# Spark Kindled construction study

The [control record](measurements.md) covers the original vest at row 1 and both blind choices. The [female trial](feminine-key.json) favored slender at 0.88 shoulder width. The [male trial](masculine-key.json) favored standard at 1.00. Aligning the shoulders and palms to the original brought both closer to slender. The fitted spans are 25/31 and 27/31. A 12 px boot, a 3.69 px palm radius and two planted soles keep the hands close to the source during recovery.

| Default | Registration | Guide | Height to crown | Shoulder span |
|---|---|---|---:|---:|
| [Female streak](feminine-study.json) | [West](feminine-fit-west.png) and [east](feminine-fit-east.png) | [SVG](../../guides/spark-kindled-feminine.svg) | 78 | 25 |
| [Male crest](masculine-study.json) | [West](masculine-fit-west.png) and [east](masculine-fit-east.png) | [SVG](../../guides/spark-kindled-masculine.svg) | 77 | 27 |

The [female](feminine-bolts.png) and [male](masculine-bolts.png) boards show all 13 cuts in both directions. Each project registers the near iris as it would appear beneath the patch. A hidden socket connects each of the 34 bolts to the skull. The exposed axes carry 152 points measured on pigment 69. The white streak remains separate. These rigid controls use the Wisp toggle. Only Air has a flight cycle.

| Additional projects | Hair options |
|---|---|
| Female | [Crop](feminine-bolts-crop.json), [crest](feminine-bolts-crest.json), [tied](feminine-bolts-tied.json), [braids](feminine-bolts-braids.json), [windswept](feminine-bolts-windswept.json), [bob](feminine-bolts-bob.json) |
| Male | [Crop](masculine-bolts-crop.json), [tied](masculine-bolts-tied.json), [braids](masculine-bolts-braids.json), [undercut](masculine-bolts-undercut.json), [tousled](masculine-bolts-tousled.json) |

The [recording](sequence.webm) shows the walk, stop and sword sequence in both directions, punch, cast, staff, bow and turn. The unarmed and casting arcs use a 1.6 times faster clock around the same 0.52 contact. Inspect anticipation at 0.345, extension at 0.52 and the held guard from 0.82. Seeking recomputes the same pose without noise.

Compare the [windup](frame-380.png), [impact](frame-391.png), [recovery](frame-409.png) and the [west](frame-511.png) and [east](frame-811.png) casts. The [female](feminine-bolts.json) and [male](masculine-bolts.json) reports sample 201 phases per action. The first staff cast covered six pixels of the female cheek. The revised palm arc stays below the hair. The check now covers the active hand in punch, unarmed cast and staff. The first blade crossed the hair. The revised wrist angle, guard and neck offset clear it. The female braid needed a 3 degree neck adjustment for the bow. At release the draw reaches 17.85 px. The staff rests beyond the boot with the gem above the rear lock. The shaft passes in front of hair on female tied and windswept and male tied, covering up to 74, 55 and 28 pixels respectively. Check the paint order there. Pigment and face remain clear. A separate 60 sample check of the shield found up to 15 pixels of the streak and 7 pixels of the braids behind its rim. Keep the rim in front of those ends and check again with painted sleeves. The [west](equipment-west.png) and [east](equipment-east.png) boards use a 12 px support spacing for axe and spear.

The [hand clearance check](palm-clearance.json) uses the entire pixel square, including the exterior outline. It follows 60 frames for each of three actions on all 13 cuts and checks the mirrored mask. The [denser sweep](palm-clearance-subframes.json) divides each interval into 20 steps for 46,059 poses. Reproduce it from the root with `node --import tsx scripts/marionette/palm-clearance.mjs --subframes`. A 30 degree staff arc, 43 degree unarmed cast and 68 degree forearm windup give minimum gaps of 0.0864, 0.1648 and 0.0371 px respectively. All three minima are on the female braids. The rear palm stays at least 1.3942 px away. Check again at final raster size. The cast still reads close to a short punch. Review the open hand and spell origin together when binding the painted palm.

These are registration and motion studies. Finished skin, long hair, eye patch, weapon binding and costume occlusion still need review.
