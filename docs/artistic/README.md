# Miniature review

[Editor and map tests](../../tests/e2e/pixel-art.spec.ts) · [Per-ancestry results](passes.json) · [Creature inventory](../bestiary/manifest.json) · [Earlier review](../composition/README.md)

![Party and large creatures on the GM Desk](scale-100.png)

The large encounter places five heroes between two ranks of monsters. The upper and lower rows show the same scale used in a real encounter. Compare [75% zoom](scale-75.png) and the crowded map with labels, health, conditions and selection at [100%](crowd-100.png) and [75%](crowd-75.png).

## Defect registry

Compare the same twenty inputs in the [previous renderer](before.png) at `6d40e79` and the [current renderer](reported.png). The [exact settings](reported.json) use row and column order, starting at the upper left. The old renderer falls back to its supported defaults when given a new haircut, tail choice or armored outfit.

| Cell or source | Cause and correction | Regression evidence |
| --- | --- | --- |
| 1.1 and 4.4 · Draken crop and tied | Speckles in the hair, cheek pigment and a second mouth competed with the eye. Cleaned all eight plates and kept the iris, horns and tail separate. | [Independent colors in the editor](draken.png), all cuts with opposite palettes and mirrored grips |
| 1.2 and 1.4 · Centaur and Changeling | Hands and exposed legs carried leather or coat colors. Reindexed exposed anatomy, including other outfits and the hands used with gear. Hooves and mane remain separate. | [Medium armor](same-7-native.png), the hand study and full palette comparisons |
| 1.3 and 5.1 · Masculine orc | Four short options left no long style. Added a bound plait on a separate extended plate with the same face and neck as the buzz cut. | [Five cuts on one body](plait.png), [saved braid and heavy armor](editor-orc.png) |
| 2.1 and 2.2 · Human tied and curls | Fixed brows met the recolored eye. Cleared baked features and redrew the eyelids and fringe boundary per cut. | [Human row](same-14-native.png), enlarged eye study, color changes on bare heads |
| 2.3 and 5.2–5.4 · Boreal, Harpy and Lepus | Mechanical armor used to cover the selected coat. Replaced that layer with complete light, medium and heavy outfits. A sword and shield still follow equipped gear. | Compare 2.3 with 5.2 using identical equipment. The raster test also checks that changing armor statistics alone leaves clothing intact. |
| 2.4 · Kobold | Tail scales shared the skin channel. Added a dedicated tail mask and a match-scales default for existing sheets. The old thumbnail framing also hid subtle cheek markings. | [First crop](kobold-before.png) and [cheek-centered crop](editor-kobold.png), plum and matched scales tested in the editor |
| 3.1–3.2 · Braided Hobbit and Infernal | Stray bangs and exaggerated smiles ran into the eye. Cleared the braid edge and reduced the smile to a single small gesture. | [Both bases](same-0-native.png), native and enlarged face sheets |
| 3.3–3.4 · Harpy | A patch of crown color interrupted the fringe. Integrated the crest and circlet above the visible face. | [Harpy row](same-7-native.png) and [raised equipment](random-1983.png) |
| 4.1–4.2 · Ifrite and Sílfide | Large hair masses left too little facial space. Opened up the hairline and restored the skull under the flame and wind shapes. | [Elemental rows](same-14-native.png) and the contrast pass |
| 4.3 · Dwarf and six other beard collections | A shared beard could cover the mouth or sit off the jaw. Replaced it with 112 local drawings, four styles for each compatible head. | [Before](beards-before.png) and [after](beards.png), paired rows for Dwarf, Hobbit, Infernal, Centaur, Harpy, Changeling and Human. Each cut shows stubble, trim, full beard and moustache. |
| Armored prototypes | Early cuffs left too little hand visible. One Grimalkin tail lost its connection to the hip. Restored fists and closed the root in the body artwork. | [First cuffs](sleeves-before.png) → [revised hands](armor-0-native.png) and [early tail](tail-before.png) → [revised root](armor-5-native.png) |
| All bases | Fitting the entire image to a square penalized taller hairstyles. Each source skull now has a measured span. One uniform scale and a chin anchor keep its proportions independent of hair, horns and gear. | A 96 × 120 frame adds 24 pixels above the old origin. All 1,183 head and body combinations end on pixel row 115. The GM uses the same foot position and a common scale, while the button and footprint retain their original bounds. |

### Outfit index

Read each row as masculine light, medium and heavy, then feminine light, medium and heavy. The final three choices in each editor clothing row are complete bodies. Their source is [armored.txt](../../apps/web/src/art/atlas/armored.txt), six plates per ancestry in catalog order.

| Sheet | Rows from top to bottom |
| --- | --- |
| [1](armor-0-native.png) | Elf, Dwarf, Goblin, Hobbit, Orc |
| [2](armor-5-native.png) | Infernal, Draken, Kobold, Grimalkin, Lepus |
| [3](armor-10-native.png) | Centaur, Harpy, Changeling, Golem, Flame |
| [4](armor-15-native.png) | Water, Acid, Air, Frost, Spark |
| [5](armor-20-native.png) | Human |

### Creature changes

The [manifest](../bestiary/manifest.json) records the exact profile, variant, master, sheet slot and tactical dimensions. The [plan](../../scripts/bestiary/plan.mjs) maps each sheet to its full set of asset IDs. Family captures place the two facings together and sort by footprint. The 59 changed masters use the [saved production prompts](../bestiary/prompts) and the built-in image generator during asset creation. The application loads local artwork.

| Profiles and evidence | Observed issue and correction |
| --- | --- |
| [Earlier beasts](https://github.com/rodrigonoal/vagabond-app-cloud/blob/6d40e79/docs/bestiary/beasts.png) → [current beasts](../bestiary/beasts.png) | Simplified coats, limbs and silhouettes. Rabbit, chicken, cattle and other ordinary animals have calmer faces. The six-slot sheet returns to the original boar, bear, sabre-tooth tiger, rhinoceros, hippopotamus and wolf designs with simpler contours. The great cat and crocodiles retain a threatening expression. |
| `alligator-crocodile-giant` and `alligator-crocodile` | A first replacement was too square for the giant's four-by-two footprint. Gave the giant its own elongated silhouette, heavier jaw and tapered tail. The [mobile encounter](../bestiary/light-mobile.png) and [dark encounter](../bestiary/dark-1520.png) show both animals. The browser test checks the giant's wide aspect, distinct art key and mirror. |
| [Earlier water creatures](https://github.com/rodrigonoal/vagabond-app-cloud/blob/6d40e79/docs/bestiary/waters.png) → [current water creatures](../bestiary/waters.png) | Reduced angry brows and exposed teeth on whales, orca and great white. The megalodon keeps a long body and open jaw. Broad, separated tentacles give the kraken a clear outline. |
| [Earlier wyrms](https://github.com/rodrigonoal/vagabond-app-cloud/blob/6d40e79/docs/bestiary/wyrms.png) → [wyrms](../bestiary/wyrms.png) and [earlier undead](https://github.com/rodrigonoal/vagabond-app-cloud/blob/6d40e79/docs/bestiary/undead.png) → [undead](../bestiary/undead.png) | Replaced dense ribs, scales and trim with large shapes on the ancient and elder dragons, zombie dragon and giant skeleton. Kept recognizable wings, skulls and stance. Compare the retained giant and troll beside the party on the opening map. |
| [Hybrids](../bestiary/hybrids.png), [constructs](../bestiary/constructs.png), [otherworld](../bestiary/otherworld.png) and [monsters](../bestiary/monsters.png) | Simplified busy silhouettes including the hippogriff, chimera, bone golem, pit fiend and tarrasque. [Earlier maps](https://github.com/rodrigonoal/vagabond-app-cloud/tree/6d40e79/docs/bestiary) use the same family names. |

## Review record

The first inspection used [seed 9371](random-9371.png), the plain heads, individual bodies, medium armor comparisons, eye, ear, beard and grip studies, plus the light map. The second used [seed 1983](random-1983.png), contrasting skin and hair, marks, armed outfits, reversed poses and the dark map. Both included native and enlarged artwork. The full browser contact sheets now capture the last row even when the image is taller than the viewport. No further fitting defects were identified in these inspections.

Each run replays the original 34,088 inputs from the untouched compressed fixtures, then separately renders 82,187 expanded cases in both directions. The expanded total includes 54,418 combinations of 169 heads, seven outfits and 46 equipment configurations, plus 19,898 pairwise cases. The additional 5,376 random characters use a different seed per run. Each palette pass checks 221,876 renders against semantic color regions. These are automated counts. The visual review uses the contact sheets and live scenes.

### Reproduce

Run from the repository root in PowerShell with Chromium installed for Playwright. Keep the two directories separate. The original [composition](../composition/README.md) and [registration](../registration/README.md) records retain their historical examples.

```powershell
$env:FAST_REVIEW = '1'
foreach ($seed in 9371,1983) {
  $dir = "test-results-art/session-$seed"
  $env:ART_REVIEW = $dir
  foreach ($job in 'registration-review','registration-gm','composition-landmarks','composition-review','beard-study','eye-study','ear-study','appearance-review','composition-colors') {
    node "scripts/$job.mjs"
    if ($LASTEXITCODE) { throw $job }
  }
  node scripts/artistic-review.mjs evidence faces armor wardrobe alternate
  if ($LASTEXITCODE) { throw 'sheets' }
  node scripts/composition-pass.mjs $seed
  if ($LASTEXITCODE) { throw 'seed' }
  $env:ART_REVIEW = "$dir/expanded"
  $env:EXPANDED_REVIEW = '1'
  node scripts/registration-review.mjs
  if ($LASTEXITCODE) { throw 'matrix' }
  Remove-Item Env:EXPANDED_REVIEW
}
Remove-Item Env:ART_REVIEW, Env:FAST_REVIEW
node scripts/artistic-report.mjs test-results-art/session-9371 test-results-art/session-1983
npx playwright test pixel-art --workers=1
```

The report compares deterministic outputs, checks that the two random galleries differ for each ancestry, and prints totals. Use `--save` after inspecting changes to refresh the selected evidence. Each session retains `art-evidence.json` with row-by-row settings, `landmarks.json`, the random samples and both sets of cases. Follow the [bestiary instructions](../bestiary/README.md) for all 316 variant and size cases at normal and reduced zoom in both themes.
