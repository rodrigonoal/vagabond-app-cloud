# Player art production

Use the project agent `vagabond_art_director` in [the project configuration](../../../.codex/agents/vagabond_art_director.toml). Read the [investigation](provenance.md) and open [the source comparison](source-comparison.html) locally. Record the ancestry, gender, component, slot, saved option and first affected stage. Review the unassembled PNG and the indexed plate before touching composition.

## Art direction

Open the approved [C study](../v2/assets/C-art.png), the matching [archived master](source/manifest.json) and the [production brief](prompts.md). Inspect the nearest corresponding silhouette in the right row. Use [Raijin](source/spark-kindled.png) and [Goblin](source/goblin.png) for expressive silhouettes and [Acid Kindled](source/acid-kindled.png), [Water Kindled](source/water-kindled.png), [Lepus](source/lepus.png) and [Grimalkin](source/grimalkin.png) for facial restraint.

Judge new work against the [Dwarf heads](illustrated/dwarf-clans.png), [Orc silhouettes](illustrated/orc-clan.png) and the [finished collection](gallery.html). Match their care in construction while retaining the individual anatomy. Keep the approved [traveler selections](../../../tests/fixtures/travelers.ts). Retain Raijin's white streak and sparks, curved Draken horns, the Orc mane and rustic waistcoat, fitted Goblin cowl, and Lyria's open face, waves and silk scarf.

Use integrated ImageGen with the master and C as visual inputs. Preserve the native scale, leftward three-quarter pose, weight on the feet, compact proportions, broad dark navy outline and small number of light and shadow clusters. Leave concealed eyes concealed. Keep curls close to the jaw and let long locks fall toward the shoulders. Draw complete outfits from shoulders to feet for each body, preserving the original stance, limbs, tails and wings. Fit facial hair to the intended jaw. Use the existing intermediate color keys. Request transparent padding on all sides and no grid, text or ground shadow.

Save the exact prompt, reference paths and untouched transparent PNG together. If generation is unavailable, record the missing step and stop illustration. Never draw replacement parts with geometry, recursive stamps, captured character layers or repainted body fragments. Code may extract, crop, reduce, key materials, register, compose, correct isolated pixels and validate. If the shape is wrong, return to the illustrator.

## Readability and color

Use the [miniatures skill](../../../.agents/skills/vagabond-miniatures/SKILL.md) throughout. Compare the same saved identity, stance, palette and zoom before touching the drawing. Inspect the painted material at native resolution. A scarf, mantle, sash or coat panel can identify a character on the map. Reject a color option that changes only a buckle, a scattered fringe or a few seams. Keep the primary garment distinct from the chosen secondary surface and its edging. Check both hands, fur, hooves, wings, scales, cuffs, buckles and tail after each color change.

Use the recipe's `finish` panels only for existing paint inside reviewed bounds. Keep a single sharp light on steel, warm muted planes on leather and broad folds on cloth. Check the fixed pigment keys before changing them. Use `node scripts/player-art/masks.mjs <ancestry>` to locate every isolated control pixel, including tailless garments. Inspect the highlighted coordinates against the source before correcting them. Verify the replay and repeat the scan. Use `precision.mjs` to validate the fabric and trim cross product.

Use the [accessory master](illustrated/hill-tokens.png) and `tokens.mjs` for the illustrated jewelry and paint library. Keep the marks recognizable on the selected head with the darkest and lightest skin. Bind anatomical color patterns to their painted material planes. Track the actual eye, cheek and ear on every alternate head. Recheck all combinations after covering the jaw. For the [Hobbit](illustrated/halfling-jaws.png), [Infernal](illustrated/fiend-jaws.png) and [Centaur](illustrated/centaur-jaws.png), run the mouth coverage test in `verify.mjs`. Inspect the corners of the smile, the iris and the lower lip visually too.

Follow the [map review procedure](readability/README.md). Run `readability.mjs <ancestry>` with `ART_BASELINE` pointing to an extracted copy of the preceding revision's art and appearance module and `ART_BASELINE_REVISION` set to its commit ID. Compare the left and right member of every pair at the same gameplay scale. Review the real editor, both directions in GM Desk, the tavern, snow and a dark cave in Diorama when available. Resolve defects before updating hashes. Record evidence and the exact comparison revision in production. Repeat both full catalog reviews after any correction.

## Reproduce the first conversion

From the repository root, install the isolated offline tools and verify the source hashes and first indexed output.

```sh
npm ci --prefix scripts/player-art --no-fund --no-audit --ignore-scripts
npm --prefix scripts/player-art test
node scripts/player-art/audit.mjs
```

For a standard transparent 4 by 4 sheet, the first two rows are detached heads and the last two are complete civilian outfits. Each pair runs masculine then feminine. Stage a candidate outside the application.

```sh
node scripts/player-art/stage.mjs spark-kindled path/to/master.png path/to/brief.md
node scripts/player-art/check.mjs path/to/candidate.txt
```

The staging directory includes the source, brief, hashes, candidate indices and a local comparison. Alpha at least 110 enters eight-connected component selection. Keep groups larger than 90 pixels, assign by bounding-box center and crop to the union in each cell. Preserve the aspect ratio when reducing player components to a 64-pixel long edge. A coverage threshold of 0.36 controls transparency. Average covered RGB values, find the nearest of 50 fixed pigments, then apply the original material keys. Props use 76 and the C study uses 90. These are historical first-pass rules. Later plates may use separately registered transparent margins.

## Acceptance

1. Compare every source and indexed slot at native size and enlarged. Preserve good existing layers. Select only improved pieces. Check contours and contrast before registration. Keep the master and reviewed masked plate separate.
2. Inspect high-contrast color changes for skin, hair, eyes, fabric, facial hair, horns, fur and tails. Fix any boundary leaks in the source masks. Reject unknown indices before byte decoding. Check jaw, neck, hands, grips and ground contact. Keep identifiers, gameplay and saved selections stable.
3. Run direct combinations and at least 256 seeded complete looks per gender. Inspect both orientations, all supported gear, live customization, actual GM Desk placement, and selected states at normal zoom. Verify the complete assembled sprite mirrors without changing its footprint. Keep the exact failing configuration and before and after evidence.
4. Repeat inspection after each correction. Commit a single ancestry with its prompt, original PNG, registered parts, comparison sheets, checks and review notes before starting the next. After the last one, inspect the unified collection twice without new defects. A new defect restarts that final review.

## Supplemental sheets

A full costume extension uses three columns for light, medium and heavy armor and two rows for the two bodies. A third row may contain the additional head, its variation or accessory, and the extra civilian outfit. Store the source PNG, prompt and registration JSON under `illustrated/`. The JSON records the atlas row, crop size and horizontal center. Head width preserves its source aspect ratio. Body spans and heights follow the original fitted stance. The additional converter counts full-resolution material votes inside each reduction bin to avoid mixing competing color keys. The shell example below uses PowerShell.

```powershell
$id = 'spark-kindled'
node scripts/player-art/illustrated.mjs $id
node scripts/player-art/illustrated.mjs $id --check
node scripts/player-art/contact.mjs $id
$env:ART_REVIEW = 'test-results-art/production/accepted'
node scripts/atelier.mjs $id
$env:EXPANDED_REVIEW = '1'
node scripts/registration-review.mjs $id
node scripts/composition-colors.mjs $id
$env:VAGABOND_ART_CASE = $id
node_modules/.bin/playwright test pixel-art -g 'ancestry art review' --workers=1
node_modules/.bin/vitest run tests/appearance-masks.test.ts tests/pixel-art-render.test.ts
```

With no flag the converter writes only to the ignored staging folder. `--check` compares the accepted slots with the recovered output. Use `--install` only after inspecting a staged candidate. Check wrist locations against the source masks and inspect the same combinations after each adjustment. Review the [manifest](manifest.json) before continuing. On each plates sheet the two pairs of rows compare original and current heads, then original and current clothes. The final row contains the new pieces. All is a matrix of compatible heads and outfits. Outfits includes equipped examples. Review adds seeded combinations. Larger exhaustive sheets and exact input JSON are reproducible under the selected review directory.

## Illustrated static gestures

Check the sheet with real inventory entries and the part on its own first. Use `scripts/player-art/gestures.mjs` to stage the transparent masters and read the measured local hand positions in `apps/web/src/art/carry.ts`. Preserve the exact axis of the drawing. Match hand size, distance and elevation to the ancestry and the current shoulders. Check both supporting fingers against the handle at native size, then the whole pose at player and map size. Inspect shield rims, cuffs, grip contours, hair, trailing fabric, wing underlays, talons and rear-hand visibility with both facings. Include separate samples for dual equipment in either order. Test helmet and accessory clearance. Use the same silhouette for every weight of a given body type. Confirm the new weight shift against a representative unarmored body before producing the remaining variants.

Run `node scripts/player-art/gestures.mjs --check` and `node scripts/player-art/poses.mjs human` with the matching baseline and review directory. Repeat the latter for each ancestry. Set `VAGABOND_POSE_REVIEW` to the same ancestry and run `tests/e2e/pose-review.spec.ts`. Consult [the pose review](poses/README.md) for reproduction and interpretation. Check every anatomical attachment independently against the matching hairstyle, with highly contrasting swatches and both an affected head and a working control. Record the picker and map before and after. Keep root overlap local to the individual hairstyle and protect approved faces.

## Facial hair

For Human, Hobbit, Infernal, Changeling, Harpy and Centaur, use a separate 4 by 4 transparent illustrated master with the matching ancestry, C and [the original accessory reference](source/extras.png). The four rows follow the four male jaws. The columns are short stubble, trimmed, full and moustache. Check the nose and the opening under it before accepting a design. The `beards.fits` entry for each individual cutout records its native width and the left and top offsets from the mouth. The natural aspect ratio and the 40 by 30 plate’s local mouth socket at (14, 5) stay fixed. Only transparent pixels, outline and the original hair-dye family belong here.

Run `node scripts/player-art/jaws.mjs human` with the review directory selected above. Compare each row with its bare chin at the left. Check for contact with the jaw, clear eyes and a legible separation from long hair and the collar. Preserve the earlier sheet as `beards-before.png` before installing the illustrated set.

The currently fitted four-row masters are [Human](illustrated/human-barber.png), [Changeling](illustrated/changeling-barber.png), [Fiend](illustrated/fiend-barber.png) and [Centaur](illustrated/centaur-barber.png). Each has an adjacent Markdown brief and a `beards.source` entry in its ancestry recipe. Check the nose, corner of the mouth, chin and cheek on each bare head first. Use the narrow space under the Changeling mask. Compare each Fiend again with the upright and swept sets. The mouth can shift relative to the eye on these portraits. Short cuts leave the fang visible and the two fuller cuts conceal it completely. Review the [paired plates](gallery.html#changeling) again with a contrasting dye and a high collar.

The Dwarf uses two complete sheets, [clans](illustrated/dwarf-clans.png) and [guilds](illustrated/dwarf-guilds.png). Each masculine hair option has seven entire heads including the bare jaw. The other four heads are feminine. The [Dwarf packer](../../../scripts/player-art/dwarf.mjs) preserves each chin and beard together, using the painted iris for alignment. The earlier separate facial hair study is archived and unused. Check the full lineup with `jaws.mjs dwarf`.

## Register and inspect

For Orc faces, compare the [kindred master](illustrated/orc-kindred.png) with the [matched portraits](refinement/orc/kin.png) from `orc-review.mjs`. Inspect each of the four feminine heads alone. The visible mouth seam and both tusks belong to the same broad lower jaw. Preserve the masculine set. For Harpies, compare the [civilian wing roots](illustrated/harpy-aerie.png) with the [raised wrists](refinement/harpy/flight-test.png). The small [coverts](illustrated/harpy-coverts.png) are separate painted feathers visible when a hand moves. Check all fourteen outfits with `flight.mjs` and keep the talons independent of garment trim.

- Use [clan.mjs](../../../scripts/player-art/clan.mjs) for the illustrated Orc sheets and [faces.mjs](../../../scripts/player-art/faces.mjs) for individually selected replacements. Keep a head intact when the fringe intentionally covers the eyes. The `s` material belongs only to a painted iris. Reject stamps.
- Each `rekey` or `armorKeys` entry in a recipe records a zero-based slot and runs of [x, y, previous keys, accepted keys] in native plate coordinates. Check boundaries against the full-size PNG. Never use these corrections to redraw the silhouette. Use `contrast.mjs <ancestry> faces before` and repeat with `after` to capture matching skin extremes. Substitute `armor` for the six armored bodies. The same run format in `extensionKeys` refers to the extra head, including the Draken ringlets.
- Check rear locks and foreground curls separately against shoulder, wrist and raised equipment. Register only the tucked section in `fitting.ts`. Preserve the painter's outline and the front braid. Use a matching illustrated underlay where moving an arm reveals previously hidden anatomy.
- Rebuild the [gallery](gallery.html) sheets with `node scripts/player-art/catalog.mjs compare`, then `west` and `east`, with the review directory selected above. Comparison requires Git revision `1ce387f`. Review the sheets in order. Preserve the PNGs, recipe files and hashes, including each pass's gzipped input JSON. Record the review in the manifest only after inspection.

## Protect new options

Keep the imported master, the review image and the live thumbnail distinct. Check the actual bounds of the button after CSS cropping. Compare [clipped horns](review/fiend/selector-before.png) with the [corrected selector](review/fiend/feminine-editor.png). The hair and horn options both need the full head frame. Check each style with the three illustrated horn silhouettes on each base.

Use `portraits.additions` for alternative illustrated faces. Record the source, target slots, grid and registered widths, as in the [Raijin recipe](illustrated/spark-kindled.json). Its `lining` entry crops the separately illustrated part of the travel cloak visible behind a raised sleeve. Inspect both wrists in both directions. Keep `lightningColor` independent of hair and of the white streak. Match the Infernal tail to skin, keep `hornColor` on the horns, and register `spineColor` separately from the Draken tail.

Use [garment-accents.ts](../../../apps/web/src/art/garment-accents.ts) to assign `trimColor` to a visible secondary material on each isolated garment. Prefer a scarf, cape, ruff, sash or broad hem. Follow the [Kobold and Human scarves](review/catalog/scarves.png) through their folds and trailing ends. Group shadows, midtones and highlights separately. Use the source plate coordinates to exclude belt buckles, satchel clasps, anatomy and boots that share pigments with the chosen material. Check the older ochre edges on Changeling, Harpy and Infernal garments and the exposed Harpy shanks and talons. Keep the lining synchronized when a sleeve lifts.

Compare the Original setting with crimson, ice and lime on both bases, with the default hair and beard and with equipment. The fabric and accent controls should each change a distinct area at map size. Verify that portraits without a saved `trimColor` retain the illustrated pigments. Run `node scripts/player-art/accents.mjs` with `ART_REVIEW` set to the review directory to rebuild the starting comparisons and scarf sheet from the approved choices in `refinement/catalog/west.json.gz`. When the starting looks change, verify the new west and east catalog sheets first. Keep both versions of each accent comparison in the same outfit. Check exposed eyes in black and a bright color, including under a fringe or an eyepatch.

Follow the [pixel inspection guide](precision/README.md) for each ancestry. Inspect the original, indexed plate and mask together before updating an inventory. Check the separate color controls and the fabric and trim combinations. Keep the Goblin starting outfits separate from bestiary presets. Check the [Raijin patch](precision/spark-kindled/patch.png) against the visible iris on every head and in both directions. Compare the [tied Fiend and crop controls](poses/fiend/horns/README.md) with contrasting hair and horns. Check the near root over the temple and the far root behind the fringe separately for each shape. Review all Draken horn sets with and without the tail. A Kobold tail always follows the skin, including on imported characters.

For elemental anatomy review the [Acid and Water pilot](poses/acid-kindled/pilot.png) at equal scale. Measure the skull separately from a long lock. Follow the gel color from the shadow inside the hood through the fringe, hands and feet, and protect the opening in the tied lock. Compare [all marks](poses/acid-kindled/marks.png) against the bare face before acceptance. For nonhuman faces inspect the projected snout, cheek and lower jaw at the collar in each pose. Protect irises, nose rings and horn roots, and compare the preserved base and its materials with the previous release.

Repeat the [final pixel inspection](poses/README.md#final-pixel-inspection) after the last correction. Compare each mark with the unmarked face over every beard and cut. Sample the visible pigment beneath the mark, including shadow and highlight slots 55 through 57. Keep its silhouette and alpha fixed during a color change. Compare both facings and check every garment at the collar and wrist. Verify intentional foreground contact against the isolated plate before recording the coordinates.

See the [delivery report](review.md) for reproduction commands, full-size comparisons and archived inputs. After a successful review, check the hashes, saved settings and script outputs with `npm --prefix scripts/player-art test`. The catalog inputs and the approval record belong to the same revision.

## Anatomy before illustration

Choose the matching [anatomical benchmark](proportions/README.md) before sketching a garment or an armor variant. Record the ancestry, gender, reference outfit and stance. Use the same head, colors and camera for every outfit. Check neck position, shoulder span, torso length, waist, wrists, hip height, feet and skull ratio against the recorded control. Allow room for real clothing, motion, and anatomy. A measurement outside the usual range needs a visual comparison. Preserve a correct source. Redraw a confirmed proportional defect using the illustrated design, then recheck the cuff masks, grips, supports and hair at both shoulders. Keep the previous browser capture before refreshing the review. Repeat both gameplay facings and the full comparison after the last correction.

## Illustrated additions

Start with the approved master, an equal-scale lineup and a named control on each supported base. Describe how the proposed silhouette changes the growth direction, parting, balance or negative space. Reject duplicate silhouettes, recolors counted as choices, incompatible bangs and crests, or extra surface detail used to disguise a familiar shape. Keep a repair separate from the count. Judge head scale by jaw, eyes and collar. Follow the actual anatomy through fur, stone planes, gel, feathers, fins, ears, horns and mane. Illustrate the full outfit in its supported stance. Preserve feet, existing poses and the boundaries of skin, leather, metal and cloth.

1. Save a clean baseline for the accepted catalog. Archive the transparent illustrated master, prompt, source inputs and measured recipe in `illustrated/<ancestry>-horizon.*`. Run `node scripts/player-art/additions.mjs <ancestry>` to inspect native components before install. Use `--install` only with measured landmarks and material assignments. Use `--check` to verify reproducibility. Keep older IDs and option order. Save any deliberate replacement with the exact slot and the reason it is necessary.
2. Trace the indexed pixels back to each original edge. Inspect transparency, outline width, missing tips, light leaks, shading clusters, and separate color boundaries. Inspect every join in both directions. Check every exposed iris, smile, fang, ear, beard and marking after composition. Verify every combination of resting and equipped hands, including both supports and the silhouette behind a raised hand. Compare isolated and assembled masks using opposing colors for skin, hair, cloth, accent, horns and other attachments. Inspect any small island against the source before deciding to keep it.
3. Set `ART_REVIEW=test-results-art/additions` and `ART_BASELINE=test-results-art/additions/start`. Under `scripts/player-art`, run `inspection.mjs`, `poses.mjs` and `precision.mjs` for the ancestry with `--expanded`, then `contours.mjs` and `compare-additions.mjs`. Inspect the saved comparison, details, joins, fitting, contrast and isolated masks. Compare previous saves and exported pixels, seed the randomizer, reopen the saved sheet and test the picker. Use the actual GM map at reset zoom, the player display, Live Table and Diorama under contrasting illumination. Record builds, omissions and decisions in `additions/<ancestry>`. Resolve all findings before starting the next ancestry.
4. Repeat the historical regressions in assembled form. Check the female Fiend ponytail and every horn root, the two repaired crests, Hobbit, Fiend and Centaur beard sockets, Harpy neck and wings in all armors, every female Raijin patch, Orc tusks and long hair, Kobold tail color, Draken spines and tailless bodies, and Acid Kindled anatomy under clothing. Check that clothing changes spare nearby skin and hardware. Recreate Liz with the ordinary controls, including her combined scars and freckles, windswept copper hair, warm skin, amber eye and wrapped hands. Require a clean west review followed by a clean east review after the final correction.

## Laurewind wardrobe and flight

Compare all outfits on the same anatomical control with the same colors. Describe the new silhouette, intended work or travel and construction before illustrating the two bases. Use Laurewind lore to inform drape, closures and protective layers. Keep the garment available to every class and religion. Run `node scripts/player-art/laurewind.mjs <ancestry> --check` against the illustrated master and its measured recipe. Verify independent primary, secondary and trim regions. Keep fixed metal, skin and leather separate. Check `laurewind/<ancestry>/survey.json`, joins, wrist contact and visible layers under both hands. Only the picker sorts armor to the end. Preserve identifiers, seeded choices and saves.

Match Harpies against `flight/harpy` at reset zoom. Look for uninterrupted wing contours, exposed talons, a clear neck and separate masses for hair and plumage on matching dyes. Preserve altitude and footprint. Run `node scripts/player-art/banking.mjs` with `ART_REVIEW=test-results-art/flight`. Compare every kit, especially bows, shields and shared grips, across all heads, outfits, bases and contrasting palettes. Include both map directions, mixed neighbors and the three Diorama settings.

## Face review

Open the original head, the corresponding illustrated additions and the accessory master. Record each visible cheek, brow, eye, mouth, tusk, lobe or piercing on the fitted head. Compare the bare and marked versions on each style. Use measured offsets from a visible landmark, keyed by stable hair id and base. Respect hair, beard, snout and horn overlap. Keep the open space in a hoop, darken its far arc and hide the back at the piercing. Inspect the remaining glint, metal and shadow. Do not cover irises except for a fitted patch. Verify that only its intended eye disappears on every cut.

Use `ART_REVIEW=test-results-art/faces` with `node scripts/player-art/face-review.mjs <ancestry>`. For the prior build, set ART_SOURCE and ART_APPEARANCE to the matching archived art directory and appearance module, and add `--before`. Clear both overrides for the candidate. Inspect the native face plates, beard and horn pages and the weakest skin contrast examples. Compare every option in the portrait editor with its map pixels from `tests/e2e/markings.spec.ts` using VAGABOND_MARK_REVIEW set to the ancestry. Capture both directions at reset zoom. Split large tables by facing. Preserve the evidence, affected ids and decision in `faces/<ancestry>`. Replay with `--verify` and inspect the whole catalog twice after the final revision.

## Harpies and hand equipment

For Harpies, compare the paired airborne and planted silhouettes with perch/harpy at normal map zoom alongside small and large neighbors. Preserve the same face and outfit across the two illustrated postures. Register every head, cheek and earring separately. Lift the trailing locks in flight and let them fall with gravity on the ground. Keep the pointed braid ends and ties readable. The hands end the wing-arms, with flight feathers attached along the forearms. No wings on the back. Only visible held equipment selects the planted pose, including held lights. Keep the ground anchor fixed and separate the hair from the wings even with matching dyes. Run banking.mjs and inspect both facings under contrasting Diorama lighting.

Replay `node scripts/player-art/harpy-poses.mjs --check` from the repository root. The transparent masters and material keys live with `illustrated/harpy-poses.json`. Keep the eight original glide illustrations, the two posture sheets for the heads and all four costume slots registered to the same neck. Compare both directions in the portrait editor and on the reset-zoom map. Run the seven required pilot poses plus lantern and crossbow with `VAGABOND_POSE_REVIEW=harpy` and `VAGABOND_PERCH=1`. For facial detail, run `face-review.mjs harpy` with and without `--planted` and repeat `markings.spec.ts` with and without `VAGABOND_PERCH`. Verify changing the inventory alone leaves the airborne portrait intact. Inspect the gesture plates, visible talons and feather pigments for every family. The two static poses never grant flight or change any combat statistics.

## Consolidating the catalog

Follow [the ordered procedure and per-base landmarks](polish/README.md) for a compatibility pass. Establish anatomy before fitting knuckles and facial accessories. Keep successful poses frozen as each ancestry passes. The current controls include the Harpy grip and clothing picker in both postures and the Goblin habit's restored midtone. The portable light masters are the two props in the lower row of illustrated/harpy-roost.png. The packer separates the painted flame and the glass from the handle, frame and wick. The GM's active source list controls which plate is shown. Check both emitters against the final object layer, especially when an ear or long lock of hair is close. Preserve ground coverage and all saved slots.

## Natural equipment integration

Start with the approved unarmed body and the original equipped pose. Keep each attractive, readable pose. Identify a visible defect before changing any grip. Preserve the free arm in its painted position, hanging naturally beside the body. Never pose a hand on the hip by default or alter the shoulders, torso or legs to fit an item. Keep the original grounded anatomy and clothing of the Harpy. Fold its feathered arms so the shoulder stays attached, the relaxed wrist passes in front of the hem and the feathers hang alongside the body. Avoid exaggerated elbow bends. Keep a slight diagonal for a sword and a comfortable support for a large item. Retain the ready bow and crossbow with a simple string below the face. Keep the shield in front of the forearm, the staff beside the body and lights upright. Protect the face, ears, horns and defining locks while checking the actual visible tip of the prop. Use an existing illustrated sleeve where it fits. A large item may have a single visible grip if the original blocks the outfit or expression. Keep both slots reserved and reject incompatible off-hand items. Compare original, simplified and hybrid prototypes at the same map scale in both directions. Document the specific reason for each exception. Never apply a resting pose uniformly across the collection. Preserve tactical occupancy.

Use [the three Raijin prototypes](polish/spark-kindled/hybrid.png) as a reference. Check the [editor](polish/spark-kindled/rest-portrait.png) and the [Diorama](polish/spark-kindled/rest-cavern.png). Check the original loadout after drawing. Run `node scripts/player-art/consolidation.mjs <ancestry> rest` alongside the full matrix. Confirm sleeve contact and a single visible grip for a large side carry or two for a ready ranged pose, with the same result even if the portrait includes stale off-hand data.
