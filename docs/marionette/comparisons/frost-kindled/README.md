# Frost Kindled construction study

Both profiles use standard as their parent. The [source review](measurements.md) records the first unlabelled comparisons and the coat reference. The fitted female guard lowers the rear sole by 1 px. The [original raised stance](feminine-reference-stance.json) remains available separately.

| Default | Registration | Guide | Height to crown | Shoulder span |
|---|---|---|---:|---:|
| [Female sweep](feminine-study.json) | [West](feminine-fit-west.png) and [east](feminine-fit-east.png) | [SVG](../../guides/frost-kindled-feminine.svg) | 76 | 31 |
| [Male crest](masculine-study.json) | [West](masculine-fit-west.png) and [east](masculine-fit-east.png) | [SVG](../../guides/frost-kindled-masculine.svg) | 75 | 34 |

Each cut registers three rigid crystals, a measured eye center and a rear hair edge. A short hidden attachment joins each root to the skull. The exposed axes follow the pigment estimates. Optional jewelry is separate. The [female](feminine-crystals.png) and [male](masculine-crystals.png) sheets compare all twelve sets in both directions. The last two columns add a cloak and collar at the stop and during shield use.

| Additional projects | Hair options |
|---|---|
| Female | [Braids](feminine-crystals-braids.json), [tied](feminine-crystals-tied.json), [tips](feminine-crystals-tips.json), [snow curls](feminine-crystals-snowCurls.json), [braid coil](feminine-crystals-braidCoil.json) |
| Male | [Sweep](masculine-crystals-sweep.json), [sides](masculine-crystals-sides.json), [crop](masculine-crystals-crop.json), [ice swell](masculine-crystals-iceSwell.json), [pine tail](masculine-crystals-pineTail.json) |

## Stop and gear

The [38.5-second recording](sequence.webm) shows both approaches and sword strikes, braking, shield, staff and bow in both directions, then the turn. The planted boot and the waiting sword share one deceleration function. The fitted stop settles at phase 0.58. The parent settles at 0.82. A 1.5 px transfer step prevents the wide male boot from crossing the glove on departure. The 23 px shield drop now leaves at least 2.60 px below the female rim and 2.73 px below the male rim. The [west](equipment-west.png) and [east](equipment-east.png) panels compare contacts with and without equipment. The [tool measurements](equipment.json) give a 13 px gap between grip centers.

The [first female test](feminine-first-gear.json) and [first male test](masculine-first-gear.json) used a full bow. The string crossed up to 22 pixels of the female tips haircut. The compact bow uses a 21 px string and maintains the length of both wooden limbs. A trial with a 19 px string stretched the wood. Including the lower drawing hand in the reach calculation resolved that failure. The selected draw measures 17.85 px from nock to shelf. The central braid and paired side locks require different neck inclinations. Each import restores its own pose.

The [final female](feminine-crystals.json) and [final male](masculine-crystals.json) reports sample 201 phases each for sword, staff and bow. No tested segment covered a pixel center on the translated head masks. The nearest tested gap to the combined face, iris and ice masks was 6.62 px or more. This leaves hair-edge antialiasing and the final painted layers to review. The original male mantle already covers the far palm. Test the final sleeve and glove order explicitly.

## Frame review

On the [first strike](first-128.png) a thin seam separated the cap of a crystal from the preceding facet. Using their common edge closes the gap on the [revised strike](frame-128.png). See also the [stop](frame-380.png), [shield](frame-428.png) and bow in [west](frame-556.png) and [east](frame-772.png). Each frame compares a parent with a fitted mannequin. Haircut variants are on the contact sheets above.

The final review at 24 fps confirmed connected facets on all twelve haircuts. The narrow side view stacks the three shards in projection at 822 and 892. On the braid coil the staff clearance to the center of the outer outline pixel went from 0.17 to 1.69 px. The edge clearance was at least 1.05 px at 456 and 672. The tips haircut leaves just 0.49 px from the predicted bow to the nearest corner of an outline pixel at 556 and 772. These two estimates project the alternative masks onto the sampled poses. Inspect both at native scale when binding the actual hair.

## Reproduction

Run `node scripts/marionette/verify-families.mjs frost-kindled` with Vite open. The browser test imports each project into standard and switches the crystals off and on in both directions. The motion tests check the crystal centers against the rigid skull, clearance above collar and cloak, the earlier braking contact and the support transfer. These are construction proofs. No finished skin has been accepted.
