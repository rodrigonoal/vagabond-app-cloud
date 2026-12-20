# Elf proportions and stance

These are construction studies for `elf/feminine` and `elf/masculine`. Both retain the shared biped graph. The original sprites remain in the game. The measurements and guide index carry the same [catalog revision](../../catalog.json).

## Sources and comparisons

The reference is the unarmed vest, slots 13 and 9 in `apps/web/src/art/atlas/elf.txt`, with crop hair. [Female layers](feminine-source-native.png) and [male layers](masculine-source-native.png) isolate the head, pigments, body, hands and both compositions. Compare the [female](feminine-source-3x.png) and [male](masculine-source-3x.png) enlargements. The [female](feminine-source.json) and [male](masculine-source.json) reports give source paths, hashes, crops, measured skin centroids, hairstyle offsets and clothing boundaries. Drawing coordinates start at (0,24) on a 96 × 120 canvas. West uses pixel centers. East mirrors x about 48.

The art director compared three spans per profile before opening the keys. Each column used the same prop, phase and floor. All 72 poses were reachable.

| Body | Blind comparison | Unarmed vest overlay | Selection |
|---|---|---|---|
| Female | [West](feminine-west-blind.png), [east](feminine-east-blind.png) | [West](feminine-west-reference.png), [east](feminine-east-reference.png) | [Column 2](feminine-key.json), very slender, shoulder span 24.18 px |
| Male | [West](masculine-west-blind.png), [east](masculine-east-blind.png) | [West](masculine-west-reference.png), [east](masculine-east-reference.png) | [Column 1](masculine-key.json), slender, shoulder span 27.28 px |

The span alternatives differ by 0.08 of the human span. Shoulder positions estimated from seams have about 2 px uncertainty. Changing height alone lowered the hands further. The next comparisons separate skull height, iris level, neck length, skull width, iris horizontal shift, wrist targets and sole placement. The final female column also changes the two knee bend guides while keeping the feet fixed.

| Landmark in drawing pixels | [Female fit](feminine-fit.json) | [Male fit](masculine-fit.json) |
|---|---|---|
| Estimated crown to ground | 84 px, 0.9655 human | 82 px, 0.9425 human |
| Estimated skull width × height | 35 × 36 | 37 × 38 |
| Crop iris center | 44.50, 33.70 | 45.12, 37.73 |
| Shoulders | 35.41 and 59.59 at y 51 | 33.86 and 61.14 at y 54 |
| Vest palms near and far | (31.55, 63.33) and (66.17, 62.54) | (27.80, 68.80) and (67.64, 68.67) |
| Soles near and far | (40, 92) and (51, 90) | (33.5, 92) and (61, 92) |
| Overlays on four outfits | [West](feminine-fit-west.png), [east](feminine-fit-east.png) | [West](masculine-fit-west.png), [east](masculine-fit-east.png) |
| Importable posing project | [Female](feminine-study.json) | [Male](masculine-study.json) |
| Editable construction | [Guide](../../guides/elf-feminine.svg), [parts](../../guides/elf-feminine-parts.svg) | [Guide](../../guides/elf-masculine.svg), [parts](../../guides/elf-masculine-parts.svg) |

All thirteen haircuts conceal the crown. Estimated crown and chin rows are 8 and 44 for the female study and 10 and 48 for the male study. The crop ellipse fits inside the two vest silhouettes. Under tied hair, pixels outside the contour fell from 96 to 6 and 100 to 15. Maximum iris differences for other haircuts were 3.04 px in chignon and 3.34 px in cascade. The rear palm in coat differs by 2.17 and 1.69 px. Keep these discrepancies open for binding review.

## Motion review

Applying the female stance to walking left both feet unsupported in 49 of 101 samples. Static wrist targets also shortened punch travel from 23.18 to 5.76 px and 23.70 to 5.94 px. The study now releases planted targets for steps and restricts arm targets to rest. Over 101 phases of 19 grounded actions per study, all 3,838 samples maintained support and reach. The [female](feminine-motion.json) and [male](masculine-motion.json) motion reports measure individual clips before joining them. Outside rest the grips match the free-arm solve. The wing-only flight clip is excluded.

Individual clip selection jumps directly to the chosen phase. At phase zero that moved the near palm by 5.21 and 2.30 px from rest to sword, and a sole by up to 15.68 and 7.25 px from rest to walk. The [sequence](sequence.webm) shows the shared parent beside each adjusted model. It transfers support one foot at a time, walks a full cycle, brakes, recovers the calibrated guard, reaches for the blade, strikes, returns it and relaxes. The camera follows the actor. During approach the rack moves in camera space with the supporting foot. The sword contacts occur at 4.278 and 6.411 seconds. The first 1120 px recording clipped the outer sword tips and put the rack in the path of the swinging hand. The revised 1536 px recording includes the approach distance and wider margins. The minimum edge margin was 53.76 screen pixels. Hand to grip clearance during walking was at least 13.96 and 13.85 native pixels. The two supports drifted less than 1.5e-14 px relative to the stand during walk and stop. A second review caught the empty stand disappearing during the strike. It now draws behind the hand throughout. The final review confirmed the stand at frames 102, 103, 128, 136, 153 and 154 of both facings, with no remaining defect in this mannequin sequence.

## Reproduction

Run these commands from the repository root with Node 24 and a running development server. The first two compare against the checked-in boards. The last records both facings at 24 fps.

```sh
node scripts/marionette/compare.mjs elf
node scripts/marionette/family-fit.mjs elf
node scripts/marionette/reel.mjs elf
```

The two study files are separate version 1 projects. Import one in Solo and select its corresponding profile. Use **walk + sword** to inspect the full transition. Choose **Fit SVG** with the corresponding parts file for the grip test.
