# Diorama release review

The [approved tavern](../perspective/index.html) fixes furniture scale, camera angle and palette. The [perspective study](../perspective/catalog.md) records redrawn views and companion plates. Generate the furnished tavern from the encounter generator. The archived fixed tavern now exists only as a regression fixture.

## Pixel inspection

The [installed inventory](plates.md) covers 237 plates. Compare each original keyed sheet, packed alpha and native pixel view before judging detached marks. Retaining opaque ink in conversion repaired 13 plates. The other 224 retained their installed pixels in this pass. Drift ice, the torn strand of the fallen sail and fallen branches have intentional separated shapes. Preserve those gaps. The approved rectified furniture uses its own conversion path.

The inventory associates material, contact and shadow behavior with each view. Light masks use local pixels within a flame, pane or lens. Dormer glass belongs to the townhouse mask. Ice, water and metal respond to outside light. Symbols and decorative spill can appear bright without extending tactical coverage. Closed doors and walls use the existing light obstruction test. A candle on the altar is an independent Close source, including in darkness. Explicitly disabled sources stay off.

## In play

Each row shows one environment or variant. Read left to right in pairs. Each pair shows GM Desk at normal fit and GM Presentation zoomed out. The original paired frames contain both maps at both zooms. The review uses published fixtures to compare lighting pixels, contact geometry, shadows, emission masks and scenery outside the grid. The privacy tests use separate hidden markers.

| Seed | Light | Elevation in the review copy |
| --- | --- | --- |
| 32 | Daylight | Generated terrain |
| 49 | Dim with a torch | Raised two levels |
| 106 | Darkness with warm and cold torches | Lowered one level |

- [room through woods](qa0.jpg)
- [road through partialFlood](qa9.jpg)
- [flooded through cemetery](qa18.jpg)
- [castleHall through oneTemple](qa27.jpg)
- [hearthTemple through seerShrine](qa36.jpg)
- [strayShrine through richDistrict](qa45.jpg)
- [alchemyLab through frozenCoast](qa54.jpg)
- [seaCave through iceCave](qa63.jpg)
- [snow through jungle](qa72.jpg)

The 225 generated scenes exercise 231 plates directly, including the [crossing deck](crossing-32-wide.jpg). Additional cases cover both orientations of [closed doors](doors.jpg), [arch and wall joins](dungeon-32-wide.jpg) and the [straw goat](sweetWorkshop-5-wide.jpg). The dungeon case changes doors on a disposable board. See also the [altar candle](temple-106.jpg) and [tavern](tavern-106.jpg) in darkness. Compare approach tiles at doors in both views. Hidden gates must not cut a path into the public backdrop.

Ruinous League reuses the visible exploration or combat board, party miniatures, equipment lights and projection. Verify a concealed trap, a revealed passage, a battle, a projection switch and an offline reload. A sprite turns east or west with travel. A registered north or south pose takes precedence on predominantly vertical steps. A manual turn can rotate a base. Movement keeps its occupied shape and leaves objects alone.

## Reproduce from the repository root

Run the following in PowerShell with the project dependencies and Playwright installed. The review writes full frames and per-scene results under `test-results-art`. The detail run uses seed 5 for the workshop.

```powershell
node scripts/player-art/environment.mjs --check
node --import tsx scripts/player-art/environment-pixels.mjs
node scripts/player-art/environment-perspective.mjs
node scripts/player-art/environment-catalog.mjs --check
npm run build
node scripts/player-art/emission-review.mjs
$env:GM_PAIRED = '1'
$env:STUDY = 'release'
node scripts/player-art/environment-review.mjs
$env:GM_DETAILS = '1'
$env:STUDY = 'details'
node scripts/player-art/environment-review.mjs '^(crossing|dungeon|sweetWorkshop)$'
Remove-Item Env:GM_DETAILS, Env:GM_PAIRED, Env:STUDY
```
