# Spritomania — Lossless Composition

Open `/modular-sprites.html` on the development server. Choose a performance, play the cast or step through its authored poses. **Check all frames** compares each composed image with the same pose from the archived renderer at 192 × 120, including transparent pixels. The scale control changes only the display. The player app and offline installers do not import the comparison page or its data.

## What the spellbook experiment saved

The local reference was Spritomania at `fceef7da` plus the uncommitted Water Kindled work. The eight frozen performances are self-contained in this branch. The other body files and original full-size masters stay in the local reference checkout.

| Indexed animation data | Original bytes | Compact bytes |
| --- | ---: | ---: |
| 217 existing body and sword files | 6,140,693 | 6,140,693 |
| Book additions | 6,547,621 | 42,655 |
| Combined | 12,688,314 | 6,183,348 |

The combined saving is 6,504,966 bytes (51.27%). Each physical file counts once. The original book additions were 219 files serving 221 performances. The compact count is the serialized JSON payload of [four book drawings and their placements](../../../../apps/web/src/art/modular/spellbooks.json). It includes two explicit pose substitutions and seven leather glove registrations. The same combined comparison with gzip per file is 2,489,820 versus 1,166,917 bytes. These measurements exclude the development fixtures, renderer code, common catalog and editable masters. The percentages apply only to this subset of animation data.

### Authoring cost

The four drawings already existed. Their 1,817 placements required artistic decisions on the original project. This conversion added no new drawings. It preserves those decisions for 201 left-hand books and 20 sword-and-book combinations across eleven ancestries. For the Elf mantle the cloak hides the hand in two empty poses. The binding selects complete drawings 7 and 4 for positions 0 and 3. It never stretches an arm or moves a fist.

[The wardrobe](../../../../apps/web/src/art/modular/library.ts) looks up an explicit base ID and retains only the current composed performance for that actor. [Composition](../../../../apps/web/src/art/modular/overlay.ts) uses the hand-painted off-hand plate, extends cropped bounds, rebuilds the foreground runs and rebases steel masks. Head registration, tilt, costume, shoulder, hands and main weapon all come from the complete source drawing. The open page supplies the cast origin. A sword keeps its own cut and loses the free-hand punch. Switching to an unsupported entry clears the cached result. The app keeps its existing renderer during the experiment.

## Visual regression suite

The [original frame sheet](../../../../apps/web/src/art/modular/reference.png) was rendered independently in the preserved checkout. It contains 75 west-facing images in the following order. The opposite facing mirrors the final raster. [The inputs](../../../../apps/web/src/art/modular/benchmarks.json) include the original Harpy head plates and their fits. The grounded pose can supply those fits without changing the existing flight appearance.

| Example | Poses | What to inspect |
| --- | ---: | --- |
| Human Coat, feminine | 10 | Gloved palm and 158 ms release |
| Human Shortsword, feminine | 8 | 135 ms cut, 237 ms high cast and raised crop |
| Human Wayfarer, feminine | 12 | 154 ms cut and 205 ms low cast |
| Elf Mantle, masculine | 8 | Two alternate full poses expose the supporting palm |
| Orc Tusk, feminine | 12 | Kneeling release at 258 ms and the original blade overlap |
| Dwarf Forge, masculine | 8 | Both hands below the beard at 247 ms |
| Harpy Light Armor, feminine | 9 | Raised spread, cheek and folded wing in the grounded stance |
| Centaur Coat, feminine | 8 | Four legs, plume and 270 ms release |

The conversion matched all 221 resolved sheets, including their schedules, contact points, masks, palette keys and indexed rows. The gallery matched all 150 default renders. A separate comparison varied hair, facial details, skin, garment colors and other catalog choices with 256 seeds per example, rotating through its poses. Both directions matched on all 4,096 renders.

The Orc blade already partly crosses an iris in seven Bob and Windswept samples. The book preserves that overlap. The regression check protects the existing pixels. Treat any deliberate redrawing as a separate review.

### In-game check

A local Playwright replay in the preserved checkout substituted composed sheets for the 20 Human book entries. All 40 editor and 26 daylight map screenshots matched the originals. Five initial GM firelight captures differed by one color level near the light. With both runs advanced by 1.9 seconds before capture, all 34 firelight screenshots matched. All 526 character images collected across GM and player windows also matched byte for byte. The replay measured a median of 1.3 ms and a maximum of 5.5 ms for 100 compositions on the test machine, excluding fetch, transfer and painting.

The replay used the archived app and local test instrumentation. The permanent checks below cover the six ancestry benchmarks independently.

## Reproduce

Use Node 24 and the normal project dependencies. The permanent checks run without the archived branch.

```sh
npx vitest run tests/modular-sprites.test.ts
npx playwright test tests/e2e/modular-sprites.spec.ts --workers=1
npm start
```

For the full local audit install the offline packer dependencies with `npm ci --prefix scripts/player-art --ignore-scripts`. Run the original Spritomania Vite server on port 6391 and this branch on port 6392, or set `ART_SERVER` and `MODULAR_SERVER` to the corresponding origins.

```sh
node --import tsx scripts/player-art/modular-sprites.mjs <reference-checkout>
node scripts/player-art/modular-reference.mjs
node --import tsx scripts/player-art/modular-looks.mjs
```

The first command compares the original files with the compact records and prints storage totals. The second checks the frozen PNG against the original renderer. The third compares randomized portraits between both servers. The first two only replace fixtures with an explicit `--write`. Inspect any changed reference before accepting it.

Source artwork and the original prompt live under `docs/sprite-studies/production/spritomania/review/spellbook/` in the preserved checkout. The four indexed cells come from `spellbook.png`. The placement records come from `families.json` and the resolved `coverage.json`. The isolated book references are the [C study](../../v2/assets/C-art.png), [equipment master](../source/extras.png) and [Centaur](../source/centaur.png). No artwork was generated for this conversion.

## Decisions for future equipment

1. **Existing art** must reconstruct exactly. Stop on any changed frame, anchor, event, pigment, glow mask or rendered pixel.
2. **New compatible items** need a reviewed grip and a matching visible silhouette, weight and action. Keep the inventory ID separate from the visual choice. Inspect both directions, dyes, attachments and releases in the editor and both map windows before registering a match. Do not infer compatibility from a rules category.
3. **Exceptions** keep their own illustrated frame or full performance whenever the torso, hands, balance or concealment must change. Only register the combinations actually reviewed. A missing match remains visible as a gap.
