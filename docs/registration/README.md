# Sprite registration

**21 ancestries · 168 heads · 168 outfits · 33,900 configurations · 67,800 directional renders**

[GM encounter](encounter.png) · [Dwarf mustache before](dwarf-before.png) · [Dwarf mustache after](dwarf-after.png) · [Color and composition review](../appearance-review/README.md)

## First sweep

Each entry covers eight heads, eight outfits, compatible facial hair and marks, eye and contrast palettes, armor, grips, paired combinations and seeded characters in both directions. The count is per direction. The comparison links show the same selected cases before and after registration at double size.

| Ancestry | Cases | Inspection and correction | Evidence |
| --- | ---: | --- | --- |
| dwarf | 1626 | Moved the curled mustache up under the bare nose and down on the tied head. Shortened beard depth and fitted sleeve and hand coverage. Recheck two-hand axe silhouette in final pass. | [Before](dwarf-before.png) · [After](dwarf-after.png) · [Equipment](dwarf-equipment.png) |
| orc | 1608 | Separated tusk highlights and iris shading from hair and skin masks on all eight heads. Shifted scars onto exposed cheeks. | [Before](orc-before.png) · [After](orc-after.png) · [Equipment](orc-equipment.png) |
| human | 1634 | Moved scars away from bangs. Matched vest, coat and scarf hand spacing and lowered short facial hair to the mouth. Inspect scarf edge with raised arms in final pass. | [Before](human-before.png) · [After](human-after.png) · [Equipment](human-equipment.png) |
| elf | 1608 | Isolated highlights in white hair and braid ties from skin. Matched clasp and coat necks without shortening the pointed ears. | [Before](elf-before.png) · [After](elf-after.png) · [Equipment](elf-equipment.png) |
| goblin | 1608 | Separated eye highlights from hair dye. Registered cheek patches between the hood, large ears and small fangs. | [Before](goblin-before.png) · [After](goblin-after.png) · [Equipment](goblin-equipment.png) |
| halfling | 1626 | Fitted facial hair to short smiling jaws, moved freckles off bangs and aligned the smaller mantle grips. | [Before](halfling-before.png) · [After](halfling-after.png) · [Equipment](halfling-equipment.png) |
| centaur | 1626 | Registered forward neck and independently staggered bridle-side grips. Shortened beard plates to clear the front legs. | [Before](centaur-before.png) · [After](centaur-after.png) · [Equipment](centaur-equipment.png) |
| harpy | 1626 | Reassigned hair streaks and plume tips. Aligned hands inside wings. Recheck the wing contour during two-hand poses in the final pass. | [Before](harpy-before.png) · [After](harpy-after.png) · [Equipment](harpy-equipment.png) |
| fiend | 1624 | Removed hair pigments from tooth and mouth edges. Registered narrow jaws and adjusted hands around the tail. Inspect open space at tail root during final pass. | [Before](fiend-before.png) · [After](fiend-after.png) · [Equipment](fiend-equipment.png) |
| changeling | 1624 | Removed a duplicate iris pixel and aligned masked eye slits. Lifted sparks above the equipment silhouette after five occlusions. | [Before](changeling-before.png) · [After](changeling-after.png) · [Equipment](changeling-equipment.png) |
| draken | 1608 | Separated scale patches at the cheeks from the hair palette and protected the fang outline. Review tail edge with fiends. | [Before](draken-before.png) · [After](draken-after.png) · [Equipment](draken-equipment.png) |
| kobold | 1608 | Moved scars from frills onto the muzzle. Preserved tail scales behind active hand masks and removed double drawing in two-handed poses. | [Before](kobold-before.png) · [After](kobold-after.png) · [Equipment](kobold-equipment.png) |
| grimalkin | 1608 | Moved rings to the ear rims and fixed the shared ear lookup. Removed isolated paw-edge pixels outside two-hand sleeves. Recheck all ring wearers. | [Before](grimalkin-before.png) · [After](grimalkin-after.png) · [Equipment](grimalkin-equipment.png) |
| lepus | 1608 | Kept leg fur separate from embroidered trim. Fitted the narrower shoulders and checked upright and folded ears. | [Before](lepus-before.png) · [After](lepus-after.png) · [Equipment](lepus-equipment.png) |
| golem | 1608 | Moved cheek paint below the visor. Expanded the resting hand mask for large stone fists. Review exposed shoulders on inward grips. | [Before](golem-before.png) · [After](golem-after.png) · [Equipment](golem-equipment.png) |
| flame-kindled | 1608 | Moved sparks above the ear line, registered exposed cheeks beneath the flame fringe and lowered the wider vest hand positions. | [Before](flame-kindled-before.png) · [After](flame-kindled-after.png) · [Equipment](flame-kindled-equipment.png) |
| water-kindled | 1608 | Separated shell, necklace and belt trim from water skin. Registered the webbed hands and visible cheek below the eye. | [Before](water-kindled-before.png) · [After](water-kindled-after.png) · [Equipment](water-kindled-equipment.png) |
| acid-kindled | 1610 | Separated trim from the gel body. Registered exposed cheek and inset eyes on each crest and curl. | [Before](acid-kindled-before.png) · [After](acid-kindled-after.png) · [Equipment](acid-kindled-equipment.png) |
| air-kindled | 1608 | Moved stray skin pixels on windswept hair into the hair mask. Fitted the floating and grounded coat grips. Check cloak edges in the final pass. | [Before](air-kindled-before.png) · [After](air-kindled-after.png) · [Equipment](air-kindled-equipment.png) |
| frost-kindled | 1608 | Matched higher hands on the fur capes. Kept crystal crowns outside skin and iris masks. Review cape cuffs with two hands. | [Before](frost-kindled-before.png) · [After](frost-kindled-after.png) · [Equipment](frost-kindled-equipment.png) |
| spark-kindled | 1608 | Aligned hands under the rope belt and registered the narrow cheek below the fringe. Confirmed fixed lightning pigments. | [Before](spark-kindled-before.png) · [After](spark-kindled-after.png) · [Equipment](spark-kindled-equipment.png) |

## Final inspection

- [x] Rechecked the nine ancestries with rings on all eight heads against raised equipment. The ear and its ring now stay together in front of the prop.
- [x] Moved the cheek anchors on 40 heads where clipping or beards left too few pixels for the mark. Applied face paint before facial hair. A mark needs at least three visible pixels in the final composition.
- [x] Checked the dwarf axe and the human scarf at twice native size. Lowered the diagonal pose, fitted the second grip and bent the elbow back over the old cuff.
- [x] Checked both sexes with large hands, wings, tails and flowing capes. Beveled the glove cutout and protected indexed scales, feathers and tail pigments. Kept Draken cheek patches independent of hair and elemental tail colors.
- [x] Compared the assembled sprites in Chromium at 42 pixels per cell and on the live GM grid. The encounter test rotates a token east, south, west and north. Each step checks the canvas pixels, coordinates and label.
- [x] Verified the full directional matrix and the separate 45,290-render composition review. The visual pass covered every asset, with sampled combinations at enlarged and GM sizes. The automated pass compared every case.

At map scale, some freckles and scars resolve to a few pixels. A raised arm can cover parts of a scarf, cape or tail. A fringe or ear can hide part of a prop. The automatic checks measure contact and clipping. They cannot judge how natural a pose looks.

## Reproduce the review

Run these commands from the repository root with Node 24 and Playwright Chromium installed.

```sh
node scripts/registration-review.mjs
node scripts/registration-gm.mjs
node scripts/appearance-review.mjs
```

The first command accepts ancestry IDs, for example `node scripts/registration-review.mjs dwarf orc`. It writes sheets, exact inputs and raster hashes under `test-results-art/registration/after/<ancestry>`. Each pair shows west then east. The sheet name matches a key in `cases.json`. Read cases from left to right and top to bottom. The GM command uses a complete set of generated cases and writes `gm-*.png` in the parent folder. The last command refreshes the separate sheets under `docs/appearance-review`. Set `ART_REVIEW` to redirect any of these outputs.

Each gender has direct head × outfit, beard, mark, eye and contrast rows. Every outfit is paired with all armor weights and 46 loadouts. These include empty hands, 17 items on each side, nine two-handed poses and two sword/shield arrangements. A deterministic covering array tests every pair of values across cosmetic fields, loadout and armor. Another 64 looks per gender use seeds 2017 through 2080. The dwarf focus cases use honey skin, pearl hair, umber eyes, a copper vest and a curled mustache.

The reviewed inputs live in `cases/<ancestry>.json.gz`. The adjacent JSON lists the focus looks and the first 80 bits of SHA-256 for each west/east raster pair. Normal validation fails on configuration or pixel drift. Set `FAST_REVIEW=1` to skip writing the large matrices while retaining the checks. The regular Vitest suite replays every focus, beard and marking case and separately checks the indexed mask snapshots.

## Review a change

1. Save a clean run in a separate `before` directory using `ART_REVIEW`. To reproduce the original comparisons, set `ART_SOURCE` to a repository-relative copy of `apps/web/src/art` from commit `a9d661d`. That historical renderer had one direction. Unset `ART_SOURCE` for current validation.
2. Run the same IDs in the sibling `after` directory with `UPDATE_REGISTRATION=1`. This bypasses stored hashes while retaining the anatomical checks. Compare the sheets and the exact affected inputs.
3. For an accepted change, set `ART_REVIEW=docs/registration` and run `node scripts/registration-proof.mjs dwarf test-results-art/registration` with the appropriate ID and parent directory. The script checks that the two sets of inputs match. Save the two focus sheets alongside the equipment sheet.
4. Clear the override variables, rerun validation and inspect the diff before committing. Update mask snapshots only after checking intentional material changes.
