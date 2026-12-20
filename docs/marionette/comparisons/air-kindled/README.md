# Air Kindled construction study

The [source record](measurements.md) identifies row 2 as the vest in both original sheets. The female stance keeps the front toe planted and raises the crossed rear boot 4 px. The male stance rests on both soles. Both use a 25 px shoulder span.

| Parent | Project | Registration | Guide | Height to crown | Rear sole |
|---|---|---|---|---:|---|
| Very slender | [Female](feminine-study.json) | [West](feminine-fit-west.png) and [east](feminine-fit-east.png) | [SVG](../../guides/air-kindled-feminine.svg) | 78 | (46.5,88) |
| Slender | [Male](masculine-study.json) | [West](masculine-fit-west.png) and [east](masculine-fit-east.png) | [SVG](../../guides/air-kindled-masculine.svg) | 76 | (59.5,92) |

The [41-second recording](sequence.webm) shows both pairs at 2.4 times native scale. Its first 360 frames compare approach, braking and sword contact in both directions. Flight, staff and bow follow in two passes of 216 frames each. The final 192 frames show a turn with support transfers at each end. All frame numbers start at zero.

## Contact and movement

The initial straight blend of knee targets flipped the rear knee during the female transfer. The corrected solve rotates both endpoint bends onto the changing hip-to-ankle axis and follows the shorter arc around that axis. An already raised foot travels directly to the new contact. It has 61 percent of the step to uncross before the other foot lifts. The return reverses this order.

At 120 samples per second the largest joint step measured 0.903 px female and 0.601 px male across the 7.5-second sequence. The smallest vertical knee-to-ankle separation was 2.54 px and 3.39 px respectively. The approach retains a planted foot. In flight, the root on the floor stays fixed while the pelvis rises and the feet trail. Each stance returns to its measured contacts.

Two flexible locks follow the skull, a ribbon follows the spine and the female sash follows the pelvis. The wave travels toward the free end. The links keep their measured lengths. Rest and restraint suspend the wave. The [female](feminine-source-wisps.png) and [male](masculine-source-wisps.png) measured paths describe vest and default hair only.

## Flight and turn review

The [floating pose](after-404.png) and [landing](after-431.png) show the original single and dual contacts. In the [first cut](before-792.png) the female rear boot jumped to the wider parent footprint at the start of the turn. The [revised opening](after-792.png) keeps the facing from the preceding bow pass. The foot uncrosses during the [first transfer](after-815.png). The [last frame](after-983.png) recovers the original guard. Both recordings use the same scale.

The second review found at most 0.016 px of support drift during transfer. The female rear foot lands at frame 811 and lifts at 965. At 852 the boots overlap in projection while their centers remain over 30 px apart in 3D. The bow-to-guard tool change at 791–792 remains an editorial cut. Facing, pelvis and soles match across it. In both flight passes the floor anchor stayed at the origin. The near foot reached 13.17 px at 404 and 620 and recovered its original contact at 431 and 647.

## Equipment

The [west](equipment-west.png) and [east](equipment-east.png) panels and [tool spacing](equipment.json) cover both grips. The [female](feminine-bow.json) and [male](masculine-bow.json) bow checks translate the original isolated hairstyle with the skull for 201 samples. The short bow leaves at least 6.56 and 7.39 px respectively between the wood and the head mask. The lower limb cleared the boot by at least 1.44 px in the recording. The 22 px shield drop leaves at least 3.04 px and 2.24 px beneath the rim.

The staff uses a low grip and a projected shaft angle chosen to clear the hair with the gem. Its shaft passes in front of the trailing locks. In the first recording the projected shaft crossed up to 30 centers of ivory pixels on the female lock. Neither eye was covered. Recheck the layer order after painting. The female bow pose extends 10.15 px past the old 96 px tile. Keep the wide bounds when integrating textures.

## Verification

With Vite open, run `node scripts/marionette/verify-families.mjs air-kindled` and `node scripts/marionette/verify-reels.mjs`. The fitted endpoints, rigid links, fixed roots, raised contact, motion sampling, SVG import, JSON import, local reload and both facings are covered by `npm run measure:marionette`. The evidence covers construction controls only. Final hair, cloth, other outfits and in-game acceptance are still open.
