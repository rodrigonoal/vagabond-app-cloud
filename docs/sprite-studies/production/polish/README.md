# Character assembly review

Use the approved controls from [the anatomy study](../proportions/README.md) at the same scale as the current editor. Compare with revision `398a5310`. Preserve the 96 × 120 canvas, including 24 rows above the play area. A larger robe must still read as the same person. Protect all established art, especially Acid and Fire. Limit work beyond compatibility to the specified Goblin habit, Harpy postures, Dwarf body size, Changeling and feminine Kobold faces and Centaur waist transition.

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
| [harpy](../proportions/harpy/survey.json) | skyScout · 45,46 · 34 · 22 · 63 · 69 | vest · 45,46 · 33 · 22 · 62 · 69 |
| [frost-kindled](../proportions/frost-kindled/survey.json) | coat · 46,51 · 36 · 34 · 72 · 78 | robe · 46,49 · 34 · 33 · 68 · 75 |
| [flame-kindled](../proportions/flame-kindled/survey.json) | vest · 47,53 · 35 · 34 · 73 · 80 | court · 47,51 · 34 · 31 · 67 · 74 |
| [water-kindled](../proportions/water-kindled/survey.json) | court · 48,53 · 34 · 31 · 71 · 77 | robe · 46,51 · 34 · 28 · 67 · 73 |
| [golem](../proportions/golem/survey.json) | vest · 47,47 · 46 · 40 · 70 · 78 | vest · 47,46 · 42 · 36 · 65 · 72 |
| [grimalkin](../proportions/grimalkin/survey.json) | vest · 47,55 · 41 · 34 · 73 · 80 | mantle · 45,54 · 40 · 31 · 68 · 75 |
| [lepus](../proportions/lepus/survey.json) | vest · 46,59 · 34 · 27 · 75 · 81 | coat · 45,57 · 33 · 27 · 69 · 76 |
| [kobold](../proportions/kobold/survey.json) | scarf · 45,59 · 40 · 29 · 72 · 79 | vest · 44,58 · 40 · 27 · 68 · 75 |
