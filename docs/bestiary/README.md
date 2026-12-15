# Vagabond miniatures

[Coverage manifest](manifest.json) · [Art review and defect registry](../artistic/README.md) · [Earlier composition review](../composition/README.md) · [Lossless artwork](../../apps/web/public/miniatures) · [Production prompts](prompts)

The rulebook supplies 315 profiles. Fifty use equipped character compositions. The other 265 resolve to 238 individually cropped transparent WebP masters. The second dog size brings the number of tactical cases to 316. The manifest keeps the previous source, required artwork or loadout, anatomical notes, cell pattern, native image dimensions where applicable, fit and review status for each profile.

## Encounter review

[Light terrain](light-1520.png) · [Dark grid](dark-1520.png) · [Mobile light](light-mobile.png) · [Mobile dark](dark-mobile.png) · [Group selection](../composition/group.png) · [Footprint after dragging](../composition/footprint.png)

The family maps show west and east views side by side, in decreasing footprint height, then width, then profile ID. The art sheets show only the distinct WebP masters in each group. The GM captures include assembled characters and all shared profiles.

| Family | Profiles | GM Desk | Masters |
| --- | ---: | --- | --- |
| Human roles | 33 | [People](people.png) | Character editor |
| Humanoid creatures | 28 | [Kin](kin.png) | [Art](kin-art.png) |
| Animals and beasts | 57 | [Beasts](beasts.png) | [Art](beasts-art.png) |
| Undead | 22 | [Undead](undead.png) | [Art](undead-art.png) |
| Invertebrates | 27 | [Invertebrates](invertebrates.png) | [Art](invertebrates-art.png) |
| Slimes, fungi and plants | 23 | [Growth](growth.png) | [Art](growth-art.png) |
| Constructs and elementals | 37 | [Constructs](constructs.png) | [Art](constructs-art.png) |
| Hybrids | 21 | [Hybrids](hybrids.png) | [Art](hybrids-art.png) |
| Spirits, celestials and demons | 15 | [Otherworld](otherworld.png) | [Art](otherworld-art.png) |
| Dragons and related creatures | 19 | [Wyrms](wyrms.png) | [Art](wyrms-art.png) |
| Aquatic creatures | 21 | [Waters](waters.png) | [Art](waters-art.png) |
| Other monsters | 12 | [Monsters](monsters.png) | [Art](monsters-art.png) |

## Defects and regression cases

| Reproduction | Finding and correction | Evidence |
| --- | --- | --- |
| Giant crocodile, 4 × 2, next to common crocodile, 3 × 1 | The early generic portrait and later height compression both lost the animal's silhouette. Two independent, naturally long drawings now render at a single proportional scale. | [Beasts](beasts.png), pixel-art encounter |
| Giant, mastodon and adjacent rows | Names extended into the next row. Labels now fit within the marker and reserve room for the illustration. The mastodon raises its trunk in its 2 × 3 area. | [Kin](kin.png), [Beasts](beasts.png) |
| Ankheg and mantis | Similar silhouettes hid the difference in anatomy. The ankheg now has plated segments and oversized mandibles. | [Invertebrates](invertebrates.png) |
| Animated armor and tall indexed illustrations | Helmet plume and outlines touched the canvas boundary. Adjusted the golem helmet and tile baseline. All indexed figures have transparent margins. | [Constructs](constructs.png), pixel-art-render.test.ts |
| Ancient Ice Maw, wyvern, dragons and hydra | Same-sized Ice Maws needed a visible armor distinction. Tall dragons needed high wings. The wyvern has two hind legs and a stinger. | [Wyrms](wyrms.png) |
| Beisht Kione Dhoo and sea serpent | Shared filename let a new 8 × 1 source overwrite the maned serpent's 3 × 3 artwork. The remaining group receives an independent key. Tests reject a file shared by distinct source slots. | [Waters](waters.png), bestiary-manifest.test.ts |
| Megalodon and great white | The original short body made the 6 × 2 shark appear close in size to the 4 × 2 shark. The megalodon now has an extended tail and a low dorsal fin. | [Waters](waters.png) |
| Tarrasque, 6 × 4 | A compact low-resolution plate lacked a visible sweeping tail. The 817 × 512 illustration spans nearly six cells. | [Monsters](monsters.png) |
| Health and conditions enabled on a crowded map | The center-cell bar crossed the body or overlapped the caption. Dense mode hid single-cell bars. Health now anchors at the first occupied top cell, with conditions opposite. | [Desktop](dark-1520.png), [mobile](dark-390.png), mixed terrain tests |

## Final validation

Two consecutive full Chromium passes covered 316 cases each at 100% and 50% zoom, in both horizontal directions. All twelve light-mode maps at 100% matched the reviewed family screenshots pixel for pixel. The second pass enabled dark mode and health bars. [Reduced zoom captures](reduced) show the dark pass. At dense zoom the existing map hides single-cell labels until selection.

| Check | Result |
| --- | --- |
| Light and dark family maps | 12 + 12 passed |
| Character, legacy import, equipment, mixed encounters and tactical browser regressions | 17 passed |
| Unit suite | 3,618 passed across 52 files |
| TypeScript, API build and web build | Passed with Vite's large-chunk warning |
| Built WebP files compared with masters | 238 identical |

The mobile checks used Chromium viewports. Account navigation used simulated authentication. The review did not use a production account or a physical mobile device.

## Reproduce the review

From the repository root with the usual project dependencies and Chromium installed, run the following in PowerShell.

```powershell
npm ci --prefix scripts/bestiary
node scripts/bestiary/catalog.mjs
node scripts/bestiary/contact.mjs kin beasts undead invertebrates growth constructs hybrids otherworld wyrms waters monsters
$env:ART_BATCH='all'
$env:ART_DARK='0'
npx playwright test bestiary-art --workers=1 --output=test-results-art/light
$env:ART_DARK='1'
npx playwright test bestiary-art --workers=1 --output=test-results-art/dark
npx playwright test pixel-art --workers=1
```

Set `ART_BATCH` to a comma-separated subset to repeat a family. Set `ART_SAVE=1` during the light pass to update the normal zoom family maps. The tests read the actual GM canvas pixels and check exact reflection, transparency, clipping, occupied cells, scale, native proportions, visible bounds and label placement at 100% and 50% zoom. Dark runs also check health positioning. Inspect both captures before updating [reviewed.txt](reviewed.txt). The separate mixed encounter includes five customized heroes, nine enemies, a wall, status effects and a map underlay in the light case.

## Art pipeline

The [source inventory](../../scripts/bestiary/inventory.json) preserves the input ordering of the original direction C sheets. The [production plan](../../scripts/bestiary/plan.mjs) records replacement slots and calibration. The original fauna sheets and new designs came from offline art production. New drawings used the built-in image generator and [these prompts](prompts). No model runs in the application.

The committed WebP files preserve native resolution and alpha after isolation and edge cleanup. These files suffice for registration and review. For new source sheets, set `ART_SOURCE` to the directory containing transparent PNG sheets named by the plan. Run `node scripts/bestiary/extract.mjs beasts` for one family or pass `all`. Extraction assigns connected components in reading order and retains nearby detached details. Inspect any edge warnings, the resulting art sheet and the actual encounter before approval. The optional source PNG sheets remain in the local production workspace.

The runtime loads the relevant master on demand, retaining an indexed fallback for load failures. Fallbacks can have less detail or use an earlier shared design. A two-pixel safety margin surrounds each master. Scale and offset affect only the canvas. The domain footprint continues to govern hit testing, rotation, movement and targeting.
