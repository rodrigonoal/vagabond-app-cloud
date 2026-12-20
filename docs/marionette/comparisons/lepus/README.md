# Lepus mannequin study

## Anatomy and projection

The first choice was column three for the [female](feminine-west-blind.png) and two for the [male](masculine-west-blind.png) in both directions. Both proposed a 31 px span. After registering the hands and isolating the head, the shoulder landmarks in the vest supported narrower spans. Compare the [female](feminine-fit-west.png) and [male](masculine-fit-west.png) overlays with their [east](feminine-fit-east.png) [counterparts](masculine-fit-east.png).

| Measured or estimated in native pixels | Tips | Tuft |
|---|---|---|
| Source | [Female layers](feminine-source-native.png) | [Male layers](masculine-source-native.png) |
| Height to crown, excluding ears | 66 | 65 |
| Full outline height | 90 | 89 |
| Estimated head without ears | 34 × 33 | 35 × 34 |
| Iris center | 49.40, 47.91 | 50.53, 49.28 |
| Span and shoulder Y | 26, 64 | 27, 65 |
| Ear lengths | 27.02 and 32.14 | 26.04 and 33.96 |
| Near and far foot contacts | 31, 92 and 54.5, 91 | 28.5, 92 and 62.5, 92 |

The [female](feminine-source-ears-3x.png) and [male](masculine-source-ears-3x.png) ears have independent skull pivots. The fringe hides their lower edges, so their bases are estimates. The tips are visible in the isolated heads. The nose remains inside the head envelope. The fitted [female](feminine-study.json) and [male](masculine-study.json) projects store the two axes independently of the skull size. The [female source stance](feminine-reference-stance.json) retains the 1 px lift on the far boot. The guard plants both feet. The female foot proxy uses the mean width of the observed 19 and 15 px footprints.

The archive matched the four civilian outfits on both sides. The [female measurements](feminine-source.json) and [male measurements](masculine-source.json) cover the reference cuts. Review the scarf separately when binding. Its far palm shifts inward 6.16 and 4.07 px respectively. Some other hairstyles reach above Y zero or extend well to either side. The two reference guides alone cannot certify clearance for those variants.

## Movement and equipment

Compare [the first pass](before-sequence.webm) with [the revision](sequence.webm). Each includes 552 frames at 24 fps with the shared approach and strike, staff and turn. Compare the [first west](before-equipment-west.png) and [east](before-equipment-east.png) boards with the [revised west](equipment-west.png) and [east](equipment-east.png) boards.

On the first attempt to lift the gem above both ears the supporting arm could not reach the staff. The solver now computes the closest point on each projected ear axis. A clear lateral path keeps the staff planted without lifting the elbow. The 101-sample cast retained at least 4.95 and 3.43 px between the gem and the ear envelope, allowing 7 px for the ear and 5 for the gem.

The [initial male guard](before-masculine-study.json) left 3.41 px from elbow to grip while braking. Removing the wrist lift and reducing the arm ratio from 0.94 to 0.91 restored a minimum of 4.77 px. In the first video both hands covered the boot tops while turning. The free hand also overlapped the boot during staff recovery. The turn now reserves clearance for both feet throughout the support transfer. During the cast the elbow relaxes as the arm extends, then returns to the raised guard.

| Motion | First pass | Revision |
|---|---|---|
| Elbow at the brake | [44](before-44.png), [224](before-224.png) | [44](after-44.png), [224](after-224.png) |
| Approach | [96](before-96.png), [276](before-276.png) | [96](after-96.png), [276](after-276.png) |
| Sword recovery | [156](before-156.png), [336](before-336.png) | [156](after-156.png), [336](after-336.png) |
| Staff guard | [360](before-360.png), [504](before-504.png) | [360](after-360.png), [504](after-504.png) |
| Turn | [431](before-431.png), [475](before-475.png) | [431](after-431.png), [475](after-475.png) |

The review found at least 2.63 px of vertical clearance in the staff guard and at least 4 px in the turn after the correction. The first wrist adjustment changed the depth of the short arms by up to 2 px at the back of the turn. Retaining the original depth plane for unloaded hands restored the mirrored coordinates. The closest remaining margin in motion was 0.78 px on the approach and recovery frames. Recheck against the inked glove and boot silhouettes.

Run `node scripts/marionette/verify-families.mjs lepus` with Vite running to reproduce the fit and equipment comparisons. These studies cover controls and diagnostic volumes. Illustrated ear motion, the remaining hairstyles and the costume bindings still require review.
