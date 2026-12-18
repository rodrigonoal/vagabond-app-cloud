# Proportion review • full-stack players

[Initial sheets](before/index.html) · [Initial measurements](before/anatomy.json) · [Approved C study](../../v2/assets/C-art.png) · [Travelers](../review/travelers/travelers.png) · [Isolated historical study](../source-comparison.html)

## Read the evidence

At the starting revision `e640e655`, the full-stack renderer had 21 playable ancestries, two body variants per ancestry and 383 body and outfit pairs. The [wardrobe](before/all-body.png), [facial pigment](before/all-mask.png), [plain](before/all-plain.png) and [equipped](before/all-kit.png) sheets use the same bottom alignment. A 128 × 120 frame contains the 96-pixel registration space, lateral equipment margins and 24 pixels of headroom. The foot landmark is row 91 in registration space. Columns run left to right in saved option order. Each ancestry sheet shows the masculine body above the feminine body. Each four-row group shows the outfit, exposed facial pigments, an unadorned look and an alternate cut with gear. A blank patch in the pigment view can simply be missing art under integrated hair. Only visible pigments are evidence. The first neutral hairstyle stays fixed across outfits in the plain row. The gear row deliberately varies the hairstyle and detail.

Each review below covers the original PNG, the isolated head and garment plates with their material masks under [precision](../precision/README.md), then the corresponding rendered sheet. Use the linked ancestry name to inspect its outfits. Each full facing grid in the index includes all saved cuts crossed with all outfits for its base. The complete wardrobe here means playable options in the full-stack catalog, including armor and the newer illustrated suits. Skin palettes, accessories and weapons have representative examples in these sheets.

The first two numeric columns report **skull width × height / chin-to-foot length / head share** for masculine and feminine bases. Values are registration landmarks in native pixels, followed by skull height divided by skull-top-to-foot distance, rounded to percent. The last measurement reports the span in pixels between the two resting hand sockets, masculine then feminine, across all outfits. The facial paint and full silhouettes remain necessary for judgement. Antlers, braids, masks, pointed ears, wings, tails and weapons can all change the bounding rectangle without changing bone lengths. Body-only proportions are judged within the same stance before comparing different species.

## Findings by ancestry

| Ancestry | Masculine | Feminine | Hand span | Visual finding |
|---|---|---|---|---|
| [Elf](before/elf.png) | 37×38 / 43 / 47% | 35×36 / 47 / 43% | 32–42 / 32–37 | Long legs, slim waist and a narrow jaw distinguish the tall frame. Ear points run beyond the skull. The side-step and narrow hands survive the long coat, petals and silk. Retain the open face, waves and scarf. |
| [Dwarf](before/dwarf.png) | 45×40 / 31 / 56% | 41×38 / 35 / 52% | 51–58 / 48–53 | The nose, low brow and full jaw sit on broad shoulders. Braids frame the belt. Short boot spacing and wide fists still read with full beard and armor. Keep this stocky silhouette. |
| [Goblin](before/goblin.png) | 42×38 / 31 / 55% | 37×35 / 35 / 50% | 36–45 / 34–39 | The fitted cowl adds height while the cheek, narrow shoulder line and slight forearms still read. Wide ears and compact feet distinguish it from the Dwarf. |
| [Hobbit](before/halfling.png) | 36×36 / 28 / 56% | 35×35 / 30 / 54% | 36–43 / 33–38 | Shortest upright frame alongside Lepus at 64–65 px. Curls widen the temples. The visible belt and splayed feet keep the compact chest legible beneath the mantle. |
| [Orc](before/orc.png) | 48×45 / 38 / 54% | 43×41 / 41 / 50% | 57–62 / 50–60 | Broad jaw with paired tusks, thick upper arms and large gripping hands. The broad stance and jaw-to-shoulder balance work through all clothing changes, especially the rustic waistcoat. |
| [Infernal](before/fiend.png) | 36×35 / 37 / 49% | 34×34 / 40 / 46% | 33–43 / 31–37 | The horns and crown increase apparent height. The narrow chin meets the raised collar cleanly and the tail remains distinct from the off hand. Shorter limbs fit the tapered coat. |
| [Draken](before/draken.png) | 37×37 / 38 / 49% | 36×36 / 40 / 47% | 40–45 / 37–42 | Curved horns and broad hair account for the generous head outline. A sturdy core, forearms and planted stance remain visible with the ridged coat. The tail has its own mass. |
| [Kobold](before/kobold.png) | 45×40 / 29 / 58% | 43×40 / 31 / 56% | 36–41 / 34–40 | **Revise.** The snout, frill and jaw are convincing when isolated. Both bodies compress the distance between neck and belt. The short forward arms crowd the lower jaw. The scarf and short hood show the mismatch best. |
| [Grimalkin](before/grimalkin.png) | 42×41 / 34 / 55% | 41×40 / 35 / 53% | 47–49 / 40–47 | **Revise.** Original round fists flatten on the core wardrobe, especially the feminine mantle. The cat's eyes and muzzle sit cleanly on the detached head. The higher illustrated capes crowd the jaw at composition. Keep the curled tail and crossing step. |
| [Lepus](before/lepus.png) | 35×34 / 30 / 53% | 34×33 / 32 / 51% | 36–43 / 32–38 | Tall ears create the height difference between cuts. Dropped ears expose the same small muzzle, short forearms and broad padded feet. Knee spacing survives the long mantle. |
| [Centaur](before/centaur.png) | 29×30 / 47 / 39% | 28×30 / 48 / 39% | 26–32 / 24–32 | The smallest human head belongs to a half torso above the forelegs. Compact hands meet in front of the chest and the four-legged stride carries the longer body and tail. The lower head share fits this anatomy. |
| [Harpy](before/harpy.png) | 33×34 / 39 / 47% | 32×33 / 39 / 46% | 30 / 30 | The head sits over the central narrow rib cage. Folded wings add shoulder width. Exposed talons maintain contact below the robe, and the hands clear the outer feathers while carrying a shield. |
| [Changeling](before/changeling.png) | 36×36 / 44 / 45% | 34×34 / 45 / 43% | 37–45 / 36–43 | The marking across the eyes belongs to the face. The slim long coat leaves room for both hands and an open step. The hand-height difference follows the stance. |
| [Golem](before/golem.png) | 47×46 / 43 / 52% | 42×42 / 44 / 49% | 55–58 / 50–55 | Tallest registered frame at 89/86 px. A square visor or sculpted brow meets the upper shell. Huge fists balance the block head. Sturdy short legs and planted heels fit the weight. |
| [Flame Kindled](before/flame-kindled.png) | 35×35 / 35 / 50% | 34×34 / 39 / 47% | 44–50 / 39–46 | Flame crests rise far above the small face. The bent arm clears the sash, the wider chest supports the shoulder folds and the feminine step remains visible below flowing cloth. |
| [Water Kindled](before/water-kindled.png) | 36×34 / 36 / 49% | 35×34 / 38 / 47% | 42–46 / 35–46 | Crest and foam can overhang the forehead. Fin, cheek, neckline, shell pin and gloves remain individually readable. The stepping pose supports the long hem. |
| [Acid Kindled](before/acid-kindled.png) | 36×34 / 40–43 / 44–46% | 36×34 / 43 / 44% | 35–44 / 32–40 | The fluid cap and trailing droplets change the silhouette independently of the face. The modern plates have defined legs and a small waist. Allow the painted robe and arm poses to vary at the neck. |
| [Air Kindled](before/air-kindled.png) | 36×36 / 39 / 48% | 35×35 / 42 / 46% | 35–47 / 29–36 | Hair, scarf and sleeve point downwind. The slightly pitched head, reaching hand and narrow single planted foot in the running pose form a coherent line. |
| [Frost Kindled](before/frost-kindled.png) | 36×36 / 38 / 49% | 34×34 / 41 / 45% | 47–50 / 37–49 | Crystals add crown height and the fur ruff broadens the shoulder line. Gloves remain distinct. The floor-length Laurewind hem covers much of the boot deliberately. |
| [Spark Kindled](before/spark-kindled.png) | 36×35 / 41 / 46% | 34×34 / 43 / 44% | 32–39 / 31–36 | Compact shoulders, a high belt and narrow boots support a broad hair mass. The small sparks and white streak belong with the head. Preserve the slender raised hand and asymmetric traveling cloak. |
| [Human](before/human.png) | 37×38 / 38 / 50% | 35×37 / 42 / 47% | 41–48 / 33–45 | The shaved cut shows the skull beneath the high silhouettes. The central chest, balanced wrists and planted stance give a useful neutral comparison for the longer Elf and wider Orc. |

The most useful benchmarks are the [Dwarf clan](../illustrated/dwarf-clans.png) for a planted jaw and hair that follows its volume, the [Orc clan](../illustrated/orc-clan.png) for muscular shoulder-to-hand transitions, and the [Elf](../source/elf.png) for a long light stance. The facial controls are [Acid](../source/acid-kindled.png), [Water](../source/water-kindled.png), [Lepus](../source/lepus.png) and [Grimalkin](../source/grimalkin.png). Their masks make clear why an attached tuft, bubble or fin cannot stand in for the skull edge.

## Locating the two compression defects

Both occur when the standard outfit tiles enter the old fitted frame in `fitting.ts` and `registration.ts`. On the original 4 × 4 source sheets, columns one through four of rows three and four are the complete civilian outfits. The [Kobold](../source/kobold.png) and [Grimalkin](../source/grimalkin.png) art and the corresponding isolated plates retain the round glove and long front panel. The assembled versions shorten both. All eight original slots per ancestry are implicated. Plate numbers below are zero-based. The 96 × 62 registered armor and independently registered additions have separate placement.

* Kobold slots 8–11 were fitted to 65 × 36, slots 12–15 to 63 × 37. The resulting height-to-width ratios are 77–79% and 65–68% of their isolated tiles. In particular the feminine scarf at slot 13 uses 63 × 37 for a 64 × 58 original. Compare [isolated garments](../precision/kobold/garments-masks.png), [Dart heads](../illustrated/kobold-dart.png), [armor](../illustrated/kobold.png) and its [archived brief](../illustrated/kobold.md).
* Grimalkin slots 8–11 were fitted to 72 × 40, slots 12–15 to 70 × 41. The resulting ratios are 61–62% and 53–57% of the isolated tiles. The feminine vest at slot 14 fits a 58 × 64 plate to 70 × 41. Compare [isolated garments](../precision/grimalkin/garments-masks.png), [tail underlays](../illustrated/grimalkin-tails.png), [armor](../illustrated/grimalkin.png) and its [archived brief](../illustrated/grimalkin.md).

These figures locate distortion and do not prescribe a universal aspect ratio. Dwarves, for example, deliberately trade height for a wider stance in the approved C art. The two affected fits are special because the glove shape, visible torso and the relative fit between old and recent suits also disagree. No new illustration or prompt is required to correct a registered frame. The old artwork remains the reference.

## Accepted registration

[Final sheets](after/index.html) · [Final landmarks](after/anatomy.json) · [All silhouettes at native resolution](after/all-plain.png) · [All armed silhouettes](after/all-kit.png)

| Ancestry | Same-scale garment comparisons | Matched GM Desk captures | Editor checks |
|---|---|---|---|
| Kobold | [Native](comparisons/kobold-native.png) · [2×](comparisons/kobold-double.png) · [Table scale](comparisons/kobold-table.png) | [Before](comparisons/kobold-gm-before.png) · [After](comparisons/kobold-gm-after.png) | [Masculine](comparisons/kobold-masculine-editor.png) · [Feminine](comparisons/kobold-feminine-editor.png) |
| Grimalkin | [Native](comparisons/grimalkin-native.png) · [2×](comparisons/grimalkin-double.png) · [Table scale](comparisons/grimalkin-table.png) | [Before](comparisons/grimalkin-gm-before.png) · [After](comparisons/grimalkin-gm-after.png) | [Masculine](comparisons/grimalkin-masculine-editor.png) · [Feminine](comparisons/grimalkin-feminine-editor.png) |

These comparisons preserve the same outfit, cut and equipment between each successive pair. Table scale samples a fixed half-resolution view with a 48 px core frame. The actual GM captures are separate 791 × 594 images. Both use a 12 × 9 grid and two rows per body, one facing each way. The captures use the same positions and camera. Each column in a comparison is a separate outfit. Numbers on the reduced versions follow the column order on the native sheets.

**Kobold.** The standard fits now occupy 65 × 40 and 63 × 41. The collar rises 4 pixels, with the wrists accompanying the painted gloves. The unchanged illustrated armor takes its own lower collar. Depending on the outfit the chin now clears the floor by 30–33 and 32–35 pixels. Skull share ranges from 55–57% and 53–56%. The long muzzle still hangs forward and clears the scarf knot. At table scale the separate belt, scarf and toes survive, with a much smaller body than an Orc. The sword hand and shield remain visible through the tall crests.

**Grimalkin.** The standard fits now occupy 72 × 46 and 70 × 48. The new upper body landmarks recover 6 and 7 pixels of space in the original wardrobe. The armor takes a 2-pixel lower collar. Chin clearance is 38–40 and 40–42 pixels. Skull share ranges from 51–52% and 49–50%. The raised shoulder line restores volume to the gloves and short sleeves, and lets the mantle clasp read beneath the white muzzle. The curled tail still passes behind the forearm. The narrower crossing step remains distinct from the broader base. The last two columns preserve the larger illustrated hands.

The corrections preserve the source art, head dimensions, equipment and foot reference. The two revised grids each contain 108 distinct cut and outfit pairs. I checked the west grids and then their east counterparts after the final collar adjustment. The enlarged view shows contact between jaw and collar across all armor weights. The GM views preserve the serrated scales, upright ear tips and hooked tails. The editor previews also keep their outer contours within the frame. The remaining 19 ancestries retained identical image bytes in all 114 individual comparison PNGs. Only the two affected sets and four collective views changed.

## Reproduction and limits

Use Node 24 from the root of the project. The scripts use the existing Playwright installation and the separate `scripts/player-art` PNG reader. The two inspection commands read the archived sheets. The final command lays out the matched rows in Chromium. To regenerate a set from the current renderer run `scripts/player-art/ancestry-comparison.mjs` with `ART_REVIEW` set to a separate destination. Keep the archived baseline intact.

```powershell
$review = 'docs/sprite-studies/production/ancestry-idle'
node "$review/inspect-anatomy.mjs" before
node "$review/inspect-anatomy.mjs" after
node "$review/compare-fit.mjs"
```

[Inspection script](inspect-anatomy.mjs) · [Layout script](compare-fit.mjs) · [Generator](../../../../scripts/player-art/ancestry-comparison.mjs)

Each pass checked 2,358 opposed pairs of hair and garment combinations. Every east frame matched the mirrored west frame after removing the two checkerboard colors. No empty frame or detached mass larger than 300 pixels was found. This connected-component check only detects large separations. It cannot prove a convincing neck, glove or wing. Those observations come from the visual review above. Combat, carry, movement and idle tests are separate from this static comparison.

The existing archive controls were also checked with the following filter.

```powershell
node --test --test-name-pattern 'approved C|source and original|unconverted armor|registered pieces replay.*(grimalkin|kobold)|player plate|catalog inputs' scripts/player-art/verify.mjs
```

At the time of this review 29 of 30 selected archive checks passed. The source and original indexed checks, both relevant master replays and the existing catalog comparison passed. The pre-existing inventory reconciliation in `verify.mjs` line 51 reports 767 historical entries for 769 current text plates. The two additional plates are `cards/0` and `cards/1` from revision `350ee490`. The two corrected ancestries have no missing source plates. This review does not certify the separate card inventory.
