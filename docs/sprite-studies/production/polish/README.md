# Character assembly review

Use the approved controls from [the anatomy study](../proportions/README.md) at the same scale as the current editor. Compare with revision `398a5310`. Preserve the 96 × 120 frame, including 24 rows above the play area. [Harpy flight](../span/README.md) adds 12 pixels of lateral space on each side at unchanged scale. A larger robe must still read as the same person. Protect all established art, especially Acid and Fire. Limit work beyond compatibility to the specified Goblin habit, Harpy postures, Dwarf body size, Changeling and feminine Kobold faces and Centaur waist transition.

## Work in order on one ancestry

1. Open the C illustration, original PNG, illustrated master and control for each base. Check head, chin, shoulder sockets, wrists, hip, feet and overall height. Locate the first failure in the source, material keys, fitting, composition or display. Resolve necessary structural dependencies before fitting individual features.
2. Follow the resting hands into the sleeves and check both grips. Preserve scales, fur, skin, elemental material and stone. Inspect the brow, each iris, muzzle, jaw, beard and every marking on all supported cuts. An eyepatch covers its intended iris. Fit each hoop to a lobe, rim or actual piercing. Keep the rear arc behind the ear, the center open and the front glint visible. Check both roots of each horn and the hair in front of it.
3. Apply authorized local refinements only. Preserve the stronger original. Fix silhouettes before details and use broad clusters in the existing palette. Recheck all dependent marks after a head change and all hand positions after a body change. Use illustrated parts where a new outline is required.
4. Check the grip families separately with either hand and both hand orders. Follow the cuff into the grip and check the resting hand separately. Leave the chest and expression readable. Keep shields on a supporting forearm and hanging lamps on their handle. For Harpies check both wing-arms, upright heads while carrying, airborne heads at rest and matching thumbnails. Cropping outer primaries in garment swatches is acceptable. Keep the full wings on the character. Verify both lights under GM control on the local and audience maps, including facing and movement over raised ground.
5. Check full composites. Run `consolidation.mjs <id> audit` and `consolidation.mjs <id> full` in scripts/player-art from the repository root with ART_REVIEW set to a scratch directory. The first crosses each head, outfit, beard, detail and horn with the appropriate posture. It also cycles heads across every garment and hand pair. The second crosses every head and outfit with all 413 loadouts and the possible independent ignition states. Both compare each native pixel against the opposite view. Use face-review.mjs for the skin and accessory matrix. Review pairs, joined sheets, light states and any errors.
6. Review matched palettes, equipment, backgrounds and framing at pixel, editor and map sizes. Run assembled-sprites.spec.ts with VAGABOND_ASSEMBLY set to one ancestry and ART_PREVIEW_URL pointing to the prior build. Follow with the pose, marking, proportion and offline checks. Preserve the accepted controls and freeze the ancestry. After the last correction review the collection twice, once in each direction.

## Proportional references

Each cell lists the control outfit, neck x,y, skull height, shoulder span, waist and hip in native pixels. The linked surveys contain individual joints, hand centers, sole intervals and per-cut checks. The two Harpy postures have different feet and wrist heights. Refer to [the posture plates](../perch/harpy/compare.png) for the planted pose.

| Ancestry | Masculine | Feminine |
| --- | --- | --- |
| [draken](../proportions/draken/survey.json) | dojo · 45,51 · 37 · 30 · 65 · 71 | light-armor · 44,49 · 36 · 28 · 64 · 70 |
| [dwarf](../proportions/dwarf/survey.json) | mountainRunner · 47,58 · 40 · 41 · 73 · 77 | pathfinder · 48,56 · 38 · 34 · 72 · 76 |
| [air-kindled](../proportions/air-kindled/survey.json) | updraft · 47,50 · 36 · 26 · 68 · 73 | mantle · 46,48 · 35 · 26 · 62 · 67 |
| [human](../proportions/human/survey.json) | coat · 46,51 · 38 · 29 · 74 · 78 | court · 46,48 · 37 · 30 · 64 · 70 |
| [fiend](../proportions/fiend/survey.json) | coat · 45,52 · 35 · 28 · 72 · 76 | vest · 44,49 · 34 · 26 · 65 · 70 |
| [acid-kindled](../proportions/acid-kindled/survey.json) | dojoFoam · 47,48 · 34 · 25 · 65 · 71 | scoutHood · 47,45 · 34 · 23 · 64 · 69 |
| [goblin](../proportions/goblin/survey.json) | vest · 46,59 · 38 · 29 · 75 · 80 | acrobat · 46,56 · 35 · 26 · 72 · 76 |
| [spark-kindled](../proportions/spark-kindled/survey.json) | vest · 47,49 · 35 · 27 · 68 · 73 | wraps · 47,47 · 34 · 21 · 62 · 69 |
| [elf](../proportions/elf/survey.json) | robe · 48,46 · 38 · 26 · 65 · 71 | silk · 48,43 · 36 · 23 · 64 · 70 |
| [orc](../proportions/orc/survey.json) | vest · 46,51 · 45 · 42 · 74 · 79 | scarf · 46,49 · 41 · 37 · 71 · 76 |
| [halfling](../proportions/halfling/survey.json) | courier · 46,61 · 36 · 26 · 77 · 80 | scarf · 44,58 · 35 · 23 · 72 · 77 |
| [changeling](../proportions/changeling/survey.json) | coat · 46,46 · 36 · 29 · 68 · 73 | acrobat · 46,45 · 34 · 28 · 65 · 71 |
| [centaur](../proportions/centaur/survey.json) | mantle · 32,42 · 30 · 20 · 60 · 71 | robe · 32,41 · 30 · 19 · 57 · 70 |
| [harpy](../proportions/harpy/survey.json) | skyScout · 45,39 · 34 · 22 · 55 · 65 | vest · 45,39 · 33 · 22 · 53 · 64 |
| [frost-kindled](../proportions/frost-kindled/survey.json) | coat · 46,51 · 36 · 34 · 72 · 78 | robe · 46,49 · 34 · 33 · 68 · 75 |
| [flame-kindled](../proportions/flame-kindled/survey.json) | vest · 47,53 · 35 · 34 · 73 · 80 | court · 47,51 · 34 · 31 · 67 · 74 |
| [water-kindled](../proportions/water-kindled/survey.json) | court · 48,53 · 34 · 31 · 71 · 77 | robe · 46,51 · 34 · 28 · 67 · 73 |
| [golem](../proportions/golem/survey.json) | vest · 47,47 · 46 · 40 · 70 · 78 | vest · 47,46 · 42 · 36 · 65 · 72 |
| [grimalkin](../proportions/grimalkin/survey.json) | vest · 47,55 · 41 · 34 · 73 · 80 | mantle · 45,54 · 40 · 31 · 68 · 75 |
| [lepus](../proportions/lepus/survey.json) | vest · 46,59 · 34 · 27 · 75 · 81 | coat · 45,57 · 33 · 27 · 69 · 76 |
| [kobold](../proportions/kobold/survey.json) | scarf · 45,59 · 40 · 29 · 72 · 79 | vest · 44,58 · 40 · 27 · 68 · 75 |

## Final catalog review

Open the [local comparison gallery](index.html). The [Spark](spark-kindled/hybrid.png), [Air](air-kindled/hybrid.png) and [Frost](frost-kindled/hybrid.png) strips document the original, simplified and hybrid prototypes. The final poses are in each ancestry’s `resting.png` and `hands.png`. Keep the original shoulders, free arm and assisted grip whenever the face and garment already read clearly. Preserve the ready bow. Move the large shield, staff or focus to the side only for the cases below. A relaxed grip still occupies both equipment slots when the rules require them.

Each hand sheet pairs the sword with a knife, shield, extinguished torch, lit torch, extinguished lantern and lit lantern. The second row of each base swaps hands and facing. The 504 frames include 168 lit examples. Run `node --test scripts/player-art/attachment.test.mjs` to recreate and compare their pixels. The [equipment selection tests](../../../../tests/miniature-hands.test.ts) exercise equipping, removing, swapping and excluding an incompatible off hand on both bases.

The [controls](controls.json) compare all 42 default selections and option lists with `398a5310`. In the protected group, 22,876 matched renders were identical. The other 840 changed only where a nearby item passes in front of an outer curl or ear. The [Spark staff](spark-kindled/far-staff.png) remains behind the windswept hair in the far hand. Part of the crystal is covered in both directions. The top, grip and shaft stay visible.

The automated matrix covers 1,171,926 configurations per direction, including 198,072 with light. Each head and garment uses 413 loadouts and 84 additional ignition states. There are 21,364 separate head, garment, beard, horn, marking and posture checks per direction. The final passes for 30,654 two-handed cases and 32,802 cases on affected hairstyles supersede the corresponding earlier records. Reproduce these with `rest` and `locks` in the same script as `full`. They are subsets of the total.

Both consecutive visual reviews passed on the same build. The [west review](catalog/west.json) covered 1,818 cells with [defaults](catalog/west-defaults.png), [garments](catalog/west-outfits.png), [horns](catalog/west-horns.png) and [equipment](catalog/west-trials.png). The [east review](catalog/east.json) covered a further 1,818 cells with [reversed defaults](catalog/east-defaults.png), [armor](catalog/east-armor.png), [additional styles](catalog/east-extra.png) and [equipment](catalog/east-trials.png). The manifests retain all nine sheet hashes per pass and the adjacent compressed JSON files retain their inputs. Individual reviews below include the matching editor and GM Desk comparisons.

| Ancestry | Hand pairs | Joins | Matrix | Two-handed | Side positions and follow-up checks |
| --- | --- | ---: | ---: | ---: | --- |
| [elf](elf/README.md) | [Hands](elf/hands.png) | [496](elf/audit.json) | [61628](elf/full.json) | [1612](elf/rest.json) | shield, focus |
| [dwarf](dwarf/README.md) | [Hands](dwarf/hands.png) | [1728](dwarf/audit.json) | [53676](dwarf/full.json) | [1404](dwarf/rest.json) | shield, focus · [Hair clearance](dwarf/locks.json) |
| [goblin](goblin/README.md) | [Hands](goblin/hands.png) | [496](goblin/audit.json) | [61628](goblin/full.json) | [1612](goblin/rest.json) | shield, staff, focus |
| [halfling](halfling/README.md) | [Hands](halfling/hands.png) | [1296](halfling/audit.json) | [53676](halfling/full.json) | [1404](halfling/rest.json) | staff, shield |
| [orc](orc/README.md) | [Hands](orc/hands.png) | [536](orc/audit.json) | [66598](orc/full.json) | [1742](orc/rest.json) | shield, focus |
| [fiend](fiend/README.md) | [Hands](fiend/hands.png) | [3888](fiend/audit.json) | [53676](fiend/full.json) | [1404](fiend/rest.json) | shield, focus · [Hair clearance](fiend/locks.json) |
| [draken](draken/README.md) | [Hands](draken/hands.png) | [1488](draken/audit.json) | [61628](draken/full.json) | [1612](draken/rest.json) | shield, staff · [Hair clearance](draken/locks.json) |
| [kobold](kobold/README.md) | [Hands](kobold/hands.png) | [432](kobold/audit.json) | [53676](kobold/full.json) | [1404](kobold/rest.json) | shield, staff |
| [grimalkin](grimalkin/README.md) | [Hands](grimalkin/hands.png) | [432](grimalkin/audit.json) | [53676](grimalkin/full.json) | [1404](grimalkin/rest.json) | shield, staff · [Hair clearance](grimalkin/locks.json) |
| [lepus](lepus/README.md) | [Hands](lepus/hands.png) | [432](lepus/audit.json) | [53676](lepus/full.json) | [1404](lepus/rest.json) | shield, staff |
| [centaur](centaur/README.md) | [Hands](centaur/hands.png) | [1296](centaur/audit.json) | [53676](centaur/full.json) | [1404](centaur/rest.json) | shield |
| [harpy](harpy/README.md) | [Hands](harpy/hands.png) | [2592](harpy/audit.json) | [53676](harpy/full.json) | [1404](harpy/rest.json) | staff, shield |
| [changeling](changeling/README.md) | [Hands](changeling/hands.png) | [1296](changeling/audit.json) | [53676](changeling/full.json) | [1404](changeling/rest.json) | shield |
| [golem](golem/README.md) | [Hands](golem/hands.png) | [432](golem/audit.json) | [53676](golem/full.json) | [1404](golem/rest.json) | shield, focus |
| [flame-kindled](flame-kindled/README.md) | [Hands](flame-kindled/hands.png) | [432](flame-kindled/audit.json) | [53676](flame-kindled/full.json) | [1404](flame-kindled/rest.json) | shield |
| [water-kindled](water-kindled/README.md) | [Hands](water-kindled/hands.png) | [432](water-kindled/audit.json) | [53676](water-kindled/full.json) | [1404](water-kindled/rest.json) | shield, staff · [Hair clearance](water-kindled/locks.json) |
| [acid-kindled](acid-kindled/README.md) | [Hands](acid-kindled/hands.png) | [432](acid-kindled/audit.json) | [53676](acid-kindled/full.json) | [1404](acid-kindled/rest.json) | shield, focus |
| [air-kindled](air-kindled/README.md) | [Hands](air-kindled/hands.png) | [432](air-kindled/audit.json) | [53676](air-kindled/full.json) | [1404](air-kindled/rest.json) | shield |
| [frost-kindled](frost-kindled/README.md) | [Hands](frost-kindled/hands.png) | [432](frost-kindled/audit.json) | [53676](frost-kindled/full.json) | [1404](frost-kindled/rest.json) | shield, focus |
| [spark-kindled](spark-kindled/README.md) | [Hands](spark-kindled/hands.png) | [744](spark-kindled/audit.json) | [61628](spark-kindled/full.json) | [1612](spark-kindled/rest.json) | shield, focus · [Hair clearance](spark-kindled/locks.json) |
| [human](human/README.md) | [Hands](human/hands.png) | [1620](human/audit.json) | [53676](human/full.json) | [1404](human/rest.json) | shield, focus |
