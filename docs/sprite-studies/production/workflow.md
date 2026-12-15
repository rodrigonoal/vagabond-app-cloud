# Player art production

Use the project agent `vagabond_art_director` in [the project configuration](../../../.codex/agents/vagabond_art_director.toml). Read the [investigation](provenance.md) and open [the source comparison](source-comparison.html) locally. Record the ancestry, gender, component, slot, saved option and first affected stage. Review the unassembled PNG and the indexed plate before touching composition.

## Art direction

Open the approved [C study](../v2/assets/C-art.png), the matching [archived master](source/manifest.json) and the [production brief](prompts.md). Inspect the nearest corresponding silhouette in the right row. Use [Raijin](source/spark-kindled.png) and [Goblin](source/goblin.png) for expressive silhouettes and [Acid Kindled](source/acid-kindled.png), [Water Kindled](source/water-kindled.png), [Lepus](source/lepus.png) and [Grimalkin](source/grimalkin.png) for facial restraint.

Use integrated ImageGen with the master and C as visual inputs. Preserve the native scale, leftward three-quarter pose, weight on the feet, compact proportions, broad dark navy outline and small number of light and shadow clusters. Leave concealed eyes concealed. Keep curls close to the jaw and let long locks fall toward the shoulders. Draw complete outfits from shoulders to feet for each body, preserving the original stance, limbs, tails and wings. Fit facial hair to the intended jaw. Use the existing intermediate color keys. Request transparent padding on all sides and no grid, text or ground shadow.

Save the exact prompt, reference paths and untouched transparent PNG together. If generation is unavailable, record the missing step and stop illustration. Never draw replacement parts with geometry, recursive stamps, captured character layers or repainted body fragments. Code may extract, crop, reduce, key materials, register, compose, correct isolated pixels and validate. If the shape is wrong, return to the illustrator.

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

## Facial hair

Use a separate 4 by 4 transparent illustrated master with the matching ancestry, C and [the original accessory reference](source/extras.png). The four rows follow the four male jaws. The columns are short stubble, trimmed, full and moustache. Check the nose and the opening under it before accepting a design. The `beards.fits` entry for each individual cutout records its native width and the left and top offsets from the mouth. The natural aspect ratio and the 40 by 30 plate’s local mouth socket at (14, 5) stay fixed. Only transparent pixels, outline and the original hair-dye family belong here.

Run `node scripts/player-art/jaws.mjs dwarf` with the review directory selected above. Compare each row with its bare chin at the left. Check for contact with the jaw, clear eyes and a legible separation from long hair and the collar. Preserve the earlier sheet as `beards-before.png` before installing the illustrated set.
