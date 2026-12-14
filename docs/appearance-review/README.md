# Appearance review

Run `node scripts/appearance-review.mjs` from the repository root to regenerate the sheets and validate 45,290 renders. Append one or more ancestry IDs for a partial run. Set `ART_REVIEW` to a separate directory to compare a candidate with these sheets.

The first two rows show all heads and outfits. Each half shows one gender base. Where beards are available, the next four rows pair one hairstyle per row with all beard styles and rotating outfits. Facial marks follow, then a contrasting palette. The final two rows show one base each with empty hands, sword and shield, bow, staff, heavy armor, light armor, medium armor and reversed hands.

Each stress sheet uses 64 seeded appearances across eight equipment states. Open the PNG at native resolution or zoom with nearest-neighbor scaling.

| Ancestry | Category sheet | Stress sheet | Checks |
| --- | --- | --- | ---: |
| elf | [Layers](elf.png) | [Mixed](elf-stress.png) | 1442 |
| dwarf | [Layers](dwarf.png) | [Mixed](dwarf-stress.png) | 3490 |
| goblin | [Layers](goblin.png) | [Mixed](goblin-stress.png) | 1442 |
| halfling | [Layers](halfling.png) | [Mixed](halfling-stress.png) | 3490 |
| orc | [Layers](orc.png) | [Mixed](orc-stress.png) | 1442 |
| fiend | [Layers](fiend.png) | [Mixed](fiend-stress.png) | 3490 |
| draken | [Layers](draken.png) | [Mixed](draken-stress.png) | 1442 |
| kobold | [Layers](kobold.png) | [Mixed](kobold-stress.png) | 1426 |
| grimalkin | [Layers](grimalkin.png) | [Mixed](grimalkin-stress.png) | 1426 |
| lepus | [Layers](lepus.png) | [Mixed](lepus-stress.png) | 1426 |
| centaur | [Layers](centaur.png) | [Mixed](centaur-stress.png) | 3490 |
| harpy | [Layers](harpy.png) | [Mixed](harpy-stress.png) | 3490 |
| changeling | [Layers](changeling.png) | [Mixed](changeling-stress.png) | 3490 |
| golem | [Layers](golem.png) | [Mixed](golem-stress.png) | 1426 |
| flame-kindled | [Layers](flame-kindled.png) | [Mixed](flame-kindled-stress.png) | 1442 |
| water-kindled | [Layers](water-kindled.png) | [Mixed](water-kindled-stress.png) | 1426 |
| acid-kindled | [Layers](acid-kindled.png) | [Mixed](acid-kindled-stress.png) | 1426 |
| air-kindled | [Layers](air-kindled.png) | [Mixed](air-kindled-stress.png) | 1442 |
| frost-kindled | [Layers](frost-kindled.png) | [Mixed](frost-kindled-stress.png) | 1442 |
| spark-kindled | [Layers](spark-kindled.png) | [Mixed](spark-kindled-stress.png) | 1442 |
| human | [Layers](human.png) | [Mixed](human-stress.png) | 4258 |

## What the checks cover

- Both bases, every compatible head, outfit, beard and mark crossed with eight loadouts. Palette choices cycle through each catalog. Defaults and 64 seeded characters per base are checked separately.
- Each prop on both sides and representative two-handed grips. The diagnostic brush records pixels beyond the normal canvas, neck overlap, eye placement and visibility, and beard and mark contact.
- Single-channel changes with and without heavy armor. A changed pixel must belong to that visible color mask. Beards share the hair palette. Armor has fixed pigments.
- `tests/appearance-masks.test.ts` tracks channel coordinates in the reviewed source plates. For intentional changes, inspect the affected sheets before updating snapshots.

The checks sample palettes and gear combinations. Inspect the sheets for anatomical fit and pigment choices that pixel bounds alone cannot establish.
