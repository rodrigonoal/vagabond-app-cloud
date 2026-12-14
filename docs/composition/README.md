# Miniature inspection log

The [input looks](references.json) reproduce the seven editor examples and five related earring cases in reading order on the [initial sheet](references-before.png). Baseline commit `e32ad35`. Run `node scripts/composition-review.mjs` to recreate them. The diagnostic sheets show hair in purple, skin in yellow, fabric in blue, eyes in green and scales in cyan. Each row uses catalog order with masculine then feminine heads. Below the masks, the same characters use contrasting swatches. The exact inputs for all additional checks are saved by ancestry in [registration cases](../registration/cases).

| Case and affected assets | Cause and correction | Regression evidence | Status |
| --- | --- | --- | --- |
| 1 · Changeling, both bases, all heads and exposed legs | Highlight indices covered virtually the whole face and some legs used gold. Restored a skin midtone, shadows and glints, isolated trim. | [Before](changeling-before.png) · [After](changeling-after.png) · mask and face replay | Verified |
| 3 · Dwarf, both bases, all heads, especially masculine tied | Hair and skin indices crossed at the ear, nose, jaw, bangs and braid tips. Reassigned the pixels and moved the braided cheek mark onto exposed skin. | [Before](dwarf-before.png) · [After](dwarf-after.png) · mask, beard and mark replay | Verified |
| Halfling, both bases, ear and mouth edges, feminine braid ties | Light hair left white flecks on dark skin. Removed dye from the face and skin from the braid tie and hair shine. | [Before](halfling-before.png) · [After](halfling-after.png) · mask and face replay | Verified |
| 6 · Draken, both bases, all heads and coats | Horns shared hair indices. Stray tail pixels reached cuffs and armor. Separated two horns per head and the tail, preserved decorative spines and added independent swatches. Ivory and the resistance element are the legacy defaults. | [Before](draken-before.png) · [Swatches](draken-palette.png) · [Exact inputs](draken-palette.json) · [Editor](draken-editor.png) · backup and cloud round trips | Verified |
| 7 · Infernal, feminine tied and swept, all horns | The ponytail replaced the second curled horn. Restored the horn, ear rim and band, then removed dye from horn shadows. | [Before](fiend-before.png) · [After](fiend-after.png) · all eight head masks | Verified |
| 4 · Earrings on both bases of elf, dwarf, goblin, orc, Infernal, Draken, kobold, grimalkin and lepus | Generic anchors landed in hair, cartilage and gaps. Fitted the post at the rim for each head. Only visible metal now occludes props. | [Before](ears-before.png) · [After](ears-after.png) · `node scripts/ear-study.mjs` verifies 72 posts and renders enlarged crops in the listed order. | Verified |
| 2 and 4 · Centaur and elf eyes, both bases, plus 80 related heads | A rectangular stamp cut across bangs and approached the mouth. Moved sockets, registered individual lid shapes, clipped to exposed skin and refitted the adjoining centaur and harpy marks. Preserved inset eyes. | [Before](eyes-before.png) · [After](eyes-after.png) · `node scripts/eye-study.mjs` lists row order. Pose and swatch regression. | Verified |
| 5 · Harpy feminine outfits 12–15, braid ties and cape | The trailing leg ended inside the coat. Restored a foreshortened shin and separate three-toed foot under the hem. Isolated the jewelry, cuff and mantle highlights. | [Before](harpy-before.png) · [After](harpy-after.png) · all eight bodies and armored poses | Verified |
| Human, halfling, orc, Grimalkin, centaur · both bases | Trim, cape cloth, mane shine and braid bands had skin pixels. Separated skin from these regions while retaining the orc forearms and cat tail. | Before and after masks per ancestry in this folder, [Grimalkin](grimalkin-after.png) · index snapshots and swatch replay | Verified |
| Equipment arms · all ancestries, both bases, 46 loadouts with every coat and armor | A fixed brown palm and teal sleeve obscured the selected palette. Indexed the wrist, highlights and knuckles, shaded the sleeve by material and kept the stone grip. Restored cut tail roots on armored Draken, Infernal, kobold and Grimalkin. | [Before](grips-before.png) · [After](grips-after.png) · [Pixel comparisons](swatches.json) from `node scripts/composition-colors.mjs` and the equipment sheets in registration | Verified |
| GM Desk · default hero, saved party, unknown enemy and a 4×2 profile | A local preference and portrait overlay could hide miniatures. Removed both and the permanent marker fills. Size now follows visible ink bounds, leaving cell hit targets intact. | [Encounter](encounter.png) · [Group](group.png) · [After drag and footprint selection](footprint.png) · browser tests in `pixel-art.spec.ts` | Verified |

## Cross-ancestry review

The [calibration table](landmarks.json) lists the paired head and outfit samples in catalog order. Dimensions describe the face under the hair. Ears, horns and wings move with their parent plates. Draken horn and Harpy wing locations are measured from the registered masks. The tail root table is in `miniature.ts`. Additional face and coat combinations appear at [native size](random-9371.png) and in the [independent sample](random-1983.png) with varying gear. [Editor](editor.png) · [Facial hair](beards.png) · [Hands](hand-study.png) · [Reported cases after correction](references-after.png).

The 42 px reviews cover [elf to goblin](gm-0.png), [halfling to Infernal](gm-3.png), [Draken to Grimalkin](gm-6.png), [Lepus to Harpy](gm-9.png), [Dúplice to Flame](gm-12.png), [Water to Air](gm-15.png) and [Frost to human](gm-18.png). These are Chromium contact sheets. The encounter, selection and drag captures above come from the GM Desk.

Each [pass](passes.json) checks recorded compositions in both directions, replays direct interactions and compares every visible pixel against its expected palette slot. The extra randomized checks use 128 looks per base and two distinct starting seeds. The [first sample](random-9371.json) and [second sample](random-1983.json) preserve the exact inputs of the pictured cases. Even columns face east.

Run the commands below for each seed with a different output directory. Set `FAST_REVIEW=1` to omit the large intermediate sheets. The report checks both runs for drift in inputs, hashes, direct interaction sheets, browser sheets and swatch results.

```powershell
foreach ($seed in 9371,1983) {
  $env:ART_REVIEW = "test-results-art/pass-$seed"
  node scripts/registration-review.mjs
  node scripts/appearance-review.mjs
  node scripts/registration-gm.mjs
  node scripts/composition-colors.mjs
  node scripts/composition-review.mjs
  node scripts/ear-study.mjs
  node scripts/eye-study.mjs
  node scripts/beard-study.mjs
  node scripts/composition-landmarks.mjs
  node scripts/composition-pass.mjs $seed
}
node scripts/composition-report.mjs test-results-art/pass-9371 test-results-art/pass-1983
```
