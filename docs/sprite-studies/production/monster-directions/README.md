# Monster registration and directional art

[Open the offline comparison gallery](index.html) in the repository checkout. The dragon lineup opens first. Select a surface and a window to view an actual map capture. Use **Full size** for one image pixel per CSS pixel at 100% browser zoom. Columns run from Hatchling to Young, Elder, Ancient and Zombie. Rows face west, north, east and south.

- [Compare the Sea Serpent](index.html#compare/sea-serpent) or select any of the original 42 [midpoint cases](../monster-midpoints/index.html) plus the hatchling. Each card overlays the original and revised plates in separate frames at the same 48 px cell width, with 0.58 projection. Green squares mark occupied cells. The gallery reconstructs the canvas positions from browser measurements. It omits shadows, outlines added by CSS, labels and scenery so the feet and base are easy to compare.
- [Inspect dense formations](index.html#crowd) with every adjacent square occupied. The interaction test uses the GM Desk. The public window shows the same actors without GM controls.
- Inspect the Sea Serpent at the left edge in [GM Desk](edge-sea-serpent-desk.png) and [GM Presentation](edge-sea-serpent-players.png). The viewport includes the margin outside the grid. A screenshot cropped to the grid alone cuts off the tip of the muzzle.
- [Inspect the southern Great White Shark](roster-09-desk.png) in the second row, just to the right of its east-facing side view. The isolated stern mouth replaces the smiling atlas slot.
- [Download measurements](validation.csv) for 325 profiles, 326 variants including the two dog sizes, four directions and two zoom levels. Each row represents a pair of matched windows. The original columns contain the historical 48 px observations for the comparison group.

## Review decisions

The area ratio is the smallest painted area divided by the largest for the same creature at a fixed zoom. Measure canvas pixels with alpha of at least 128 and multiply by the displayed area of a source pixel. This catches a collapse in scale. Inspect identity, support and foreshortening separately. A value of 100% can still accompany misplaced feet.

| Registration | Before | Current | Decision at 48 px |
| --- | ---: | ---: | --- |
| Sea Serpent | 1.6% | 92.1% | Keep the long side silhouette and use a sinuous turn with crest and tail visible. |
| Megalodon | 11.1% | 90.4% | Keep the broad head and show the tail receding behind the fins. |
| Giant Slug | 11.1% | 79.3% | Preserve the spots and curled body through the turn. |
| Crocodile | 12.6% | 88.9% | Keep the long muzzle and show all four legs. |
| Giant Poisonous Snake | 15.1% | 91.1% | Change the curve as the head changes ends. |
| Purple Worm | 18.4% | 76.8% | Keep the foreshortened coil. This is the lowest ratio in the roster. |
| Elephant / Mastodon | 64.6% / 73% | 100% / 100% | Use a fixed shoulder height at the existing midpoint. |
| Thunderfoot / Stone Colossus | 100% | 100% | Raise each body until the feet and shadow sit on the base. |
| Hatchling / Young | 100% / 100% | 96.9% / 97.4% | Keep the orange and red age cues, long muzzle, narrow eyes and four clawed feet. |
| Elder / Ancient / Zombie | 71.7% / 75.7% / 79.8% | 98.7% / 97.5% / 99.1% | Keep horizontal torsos, distinct forelegs and wings, and a tail trailing past the hind feet. |

The gallery records all 27 revised registrations and 16 unchanged controls. Its baseline uses the previous midpoint renderer, including its original shrinkage on a turn. The one-cell hatchling was measured separately with its original plate and fitting. All 172 pairs retain the corresponding footprint dimensions and cell count. Review captures for [grass](dragons-grass-players.png), [snow](dragons-snow-desk.png) and [stone](dragons-stone-players.png) use identical scale. At maximum density some bodies overlap. A ring of 2,792 neighboring placements across the 43 boards remained individually targetable at both zoom levels. This check covers single-cell skeletons around each subject, including concave edges and diagonals.

## Drawing and registration

Start with the existing side plate in [miniatures](../../../../apps/web/public/miniatures/). Match its outline weight, color blocks, highlights and viewing angle. The [masters](masters/) folder contains the built-in ImageGen illustrations, reference material and the prompts in matching text files. Pack only the final sheets below. Earlier concept sheets are useful for tracing revisions.

| Packed source and prompt | Use |
| --- | --- |
| [deep](masters/deep.txt), [reptiles](masters/reptiles.txt) | Serpent, worm, slug, both crocodiles and both snakes |
| [predators](masters/predators.txt), [shark](masters/shark.txt) | Sharks and whales, with a separate south-facing Great White |
| [flight-alpha](masters/flight-alpha.txt) | Two-legged Wyvern, Quetzalcoatlus, Roc and Dragon Turtle |
| [predatory-sides](masters/predatory-sides.txt), [predatory-turns](masters/predatory-turns.txt) | Ancient, Elder and Zombie Dragon |
| [hatchling-wild](masters/hatchling-wild.txt), [young-wild](masters/young-wild.txt) | Three views for each younger dragon |

The [packer](../../../../scripts/bestiary/directions.mjs) isolates complete painted poses with a transparent safety margin and writes 45 lossless [WebP files](../../../../apps/web/public/miniatures/facings/). East mirrors west. All 20 directional profiles have independently drawn north and south poses. The five true dragons also have new side views. The original files remain available for the study.

Register art in [monster-render.ts](../../../../apps/web/src/art/monster-render.ts). Heights are in column units. Support is the fraction down the painted image at which the anatomy meets its ground plane. For example, north-facing dragons have a tail below the rear feet. A low body can have a longer shadow centered under the torso. [GmSceneArt](../../../../apps/web/src/sheet/GmSceneArt.tsx) shares the projected support, scene depth, edge clearance and foreground visibility between the two map windows. Preserve the occupied-cell centroid for mounted actors and the existing fit for standard actors. Keep all visual parameters out of the tactical footprint and movement code.

## Reproduce the review

Use Node 24, the installed workspace dependencies and Playwright Chromium. From the repository root, repack the final sheets when an illustration changes.

```powershell
npm ci --prefix scripts/bestiary --no-fund --no-audit
node scripts/bestiary/directions.mjs
```

Start the local preview in one terminal.

```powershell
$env:VITE_GM_LOCAL_PREVIEW='1'
npm start -- --host 127.0.0.1 --port 4689 --strictPort
```

In another terminal run the review. Set `GM_REVIEW_URL` to the preview base URL if the port differs.

```powershell
node --import tsx scripts/bestiary/review-directions.ts
node node_modules/vitest/vitest.mjs run tests/gm-monster-render.test.ts tests/gm-footprint.test.ts
$env:ART_BATCH='all'
npx playwright test tests/e2e/bestiary-art.spec.ts tests/e2e/gm-public-diorama.spec.ts --workers=2
```

The [browser review](../../../../scripts/bestiary/review-directions.ts) seeds isolated contexts, opens the player window from the GM Desk, checks projected bounds, aspect ratio, registered shadows, neighbor hit targets, window parity and silhouette area at 28 and 48 px. A drop below 70% flags a regression for inspection. The optional argument `'^(dragons-|ring-sea-serpent$)'` limits the run to selected boards. Inspect both windows in `test-results-directions/`. The 26 roster boards alternate grass, snow, wood and stone. Three dragon boards and 43 neighbor boards complete the set. The separate public diorama tests exercise movement, rotation, zoom controls and hidden actors.

Review the new captures before updating this directory. The runner writes its output outside the recorded evidence so that a test run preserves the previous comparison.
