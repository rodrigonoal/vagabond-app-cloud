# Brawl hand review

The player compositor in `apps/web/src/art/miniature.ts` was replacing the resting hand with a fitted arm and a second illustrated fist from the equipment plate. Both hands already exist in the original outfit artwork. For a Brawl slot the compositor now leaves that outfit visible, including its cuffs and gloves. This decision conceals brass knuckles and similar items graphically. The saved loadout and the opposite weapon stay intact.

## Human at native resolution

Both captures use the same positions and scale. The columns show no gear, right Brawl, right Brawl with shield, and left Brawl with sword. The first two rows show a masculine Human facing west and east. The last two show a feminine Human in heavy armor at both facings.

![Previous equipment plate](before.png)

![Resting hands after the change](after.png)

## Punch

The previews use the actual `gestureLayers` base and arm canvases. Each pair shows rest followed by a three-pixel advance and one-pixel lift. Each ancestry appears as the masculine default facing west and the feminine heavy armor outfit facing east.

![Natural hand and punch in 21 ancestries](punch.png)

Read from left to right, then top to bottom.

- Human, Orc, Dwarf
- Halfling, Goblin, Lepus
- Draken, Elf, Fiend
- Golem, Centaur, Harpy
- Grimalkin, Acid Kindled, Spark Kindled
- Water Kindled, Air Kindled, Frost Kindled
- Flame Kindled, Kobold, Changeling

## Verification

The source controls are [Human](../../source/human.png), [Orc](../../illustrated/orc-clan.png), [Dwarf](../../illustrated/dwarf-clans.png) and the existing indexed garments. The hand comes from each garment's existing wrist mask. The Harpy keeps the flight feathers in the body plane. No atlas, illustration or prompt changed.

At native size, 4,200 Chromium checks recombined moving and stationary planes into the original pixels across 21 ancestries, two body variants and both facings. These used 19 single props in each hand and 12 paired loadouts. Another 504 checks requested a thrown knife, axe or spear after the item had left the loadout. Three default capes intentionally conceal the far hand, on the feminine Elf, feminine Air Kindled and masculine Frost Kindled. A bare gesture can use the free visible hand in these cases. When the visible hand already holds a weapon, the concealed fist stays hidden.

The focused automated checks live in `tests/weapon-light.test.ts`. They compare the two resting poses, the opposite equipment colors and the visible iris mask. These captures cover the compositor. They do not measure motion timing or battlefield lighting.
