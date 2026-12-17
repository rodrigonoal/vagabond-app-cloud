# Environmental hillclimb

[Open the local atlas and gameplay recordings](index.html) · [Final visual scores and limitations](review.md) · [Performance](performance.md)

The atlas starts with paired GM and public views. Use the catalog entries in the selector for all 75 original and revised sites at seed 32. The additional tests compare the same five material fixtures across both builds. The two dedicated studies below isolate changes to layout and height.

| Study | What to inspect |
| --- | --- |
| [Structure and placement](structure/README.md) | Connected rock, clearings, water support, door landings, hull attachment and deployment. |
| [Four compositions](structure/compositions/index.html) and [selection notes](structure/compositions/README.md) | Compare all three candidates against the installed keep, two shrines and sailing ship. The same party, 85% zoom and lighting reveal differences in circulation, wear and scale. |
| [Heights and trenches](elevation/index.html) and [geometry notes](elevation/README.md) | Switch between the three displacement trials and the chosen profile. Compare one actor at six levels, stairs, torchlit walls, flight and the five trench arrangements with and without a grid. |
| [Lighting](light.jpg), [immersion](contact.jpg) and [actor review](actor-review.md) | Inspect carried flames and compare water, snow and hoof contact. The final pass addressed the hoof overhang found during the separate miniature review. |
| [Movement and combat](living/README.md) and [weapon study](weapons/README.md) | Watch a throw, recovery, miss and return, compare three timings per family, inspect the spell mapping and replay a field independently of damage. |
| [Desk](move-desk.webm) and [player](move-player.webm) | Compare the same committed crossing. See [the original](living/cross-before.webm) and [the new pass](living/cross-after.webm) at recorded speed. |

For a quick check without the viewer, open [caves and shore](windows-0.jpg), [trail to ship](windows-4.jpg), [interiors and keep](windows-8.jpg) or [depth and water](windows-12.jpg). The corresponding phone samples are [1](phone-0.jpg), [2](phone-4.jpg), [3](phone-8.jpg) and [4](phone-12.jpg).

## Baseline

Full-stack 99d5b319, December 2026. Node 24, Chromium, offline service worker. [Actor review](actor-baseline.md). In the seed 32 survey Bran, Fia and Nim have their fixed appearances, with a bandit, archer and thug. The survey saves and reloads a disposable board before projecting it. Fixtures publish all visible terrain for parity. Hidden data requires separate tests.

[Alchemy to crossing](hill-before-0.jpg) · [Desert to ice cave](hill-before-15.jpg) · [Industrial works to rail station](hill-before-30.jpg) · [Rich district to snow street](hill-before-45.jpg) · [Lighthouse to woods](hill-before-60.jpg)

## Standards and initial decisions

- Keep the regular square grid, project its row at 0.58 width once and leave uprights uncompressed. Keep front and back edges parallel and preserve registered supports. The [tavern](../perspective/index.html) sets the table span at 1.76, chair width at 0.45–0.51 and barrel width at 0.63 cells. Check heads and feet beside the human, dwarf and centaur. Use the harpy, electric eel and young dragon for airborne, serpentine and large silhouettes.
- Use approximately 45–65 source pixels per cell on cut faces and rock masses. Reserve one or two pixels of navy ink at that density, three broad values per material, violet recesses and small warm highlights from the upper left. Keep conspicuous warm or icy accents for the focal structure. Restrict highly saturated ground to small patches. Check at normal fit after checking native alpha.
- In the [Inkarnate demonstration](https://www.youtube.com/watch?v=swPOux7o_SY), compare the top and front of the crate near 05:35, stool and tabletop around 11:08, side stairs at 16:42 and wall bays at 34:40. The final room around 51:08 makes the far wall thick, leaves the near side open and puts the strongest light in usable space. Apply this separation of floor, visible support and shadow to the actual playable surface.
- Follow the supplied forge's material path from furnace to basin, the sun court's separate landings, the storehouse's localized collapse and the ship's single contour. Keep passages clear. Use the large quiet spaces between environmental motifs in [Chained Echoes](https://www.chainedechoes.com/presskit/) and local light response in [Sea of Stars](https://sabotagestudio.com/presskits/sea-of-stars/) as direction. Preserve the existing artwork and geometry of the party.
- The cave, tunnel and connected caverns have repeated isolated moss and snow plates on continuous constructed tile. Choke lacks containment. Ice cave has a convincing rock bed. The ship has a flat transom at its bow and an unattached ornament. The bank's shore has a uniform soft outline. Flooded actors stand entirely above the water. Raised earth reads as a pasted rectangle and depressed ground as a series of dark inset panels.

## Asset audit

All 237 original IDs are indexed in the [pixel and support inventory](../consolidation/plates.md). These decisions apply to the individual IDs printed in the four contact sheets, in their original use. Placement defects take priority over a plate's native quality.

[ale-sign through crypt](catalog-0.png) · [crystal through ledge](catalog-60.png) · [ledger through sevenRing](catalog-120.png) · [shelter through yuleGoat](catalog-180.png)

| Rating | IDs | Evidence and action |
| --- | --- | --- |
| Excellent | table, table-end, chair, seat-back, seat-side, bed, bed-end, fireplace, oak-window, cottage, lodge, glacier, grotto, lighthouse, snow-pine, monolith, riverOne, whiteWolf, colossus, ivyArch, cargo, toolBench | Strong silhouettes, legible fascia and a coherent range of material values. Retain the registered pairs and landmarks. |
| Incorrect proportions in large footprints | boulder | The small painted face is sound. Replace oversized single projections with broad native rock faces. |
| Inconsistent in relief | butte, crag, ice-shelf, rampart, planks | Cropped upright and floor art used as vertical cuts introduces snow indoors, moss on soil, and flat wood without supports. Use dedicated illustrated cuts. Retain originals in their intended roles. |
| Contextually inappropriate in some recipes | ledger, prow, bush, reeds, ridge, stalagmite, ledge, scree | Check exposed decks, attachment, water support and ordinary cave placement. Retain native art for appropriate sites. |
| Good | All remaining labeled IDs on these four sheets | Preserve the native silhouettes. Keep continuity across material joins, attached lamps on the host and ground contacts under the painted support. |

No original ID was removed. Contact sheets display each PNG within a 150 × 133 box and scale down only the oversize plates. The native PNG checks verify dimensions, edge ink, transparency, components and emitter regions separately.

### New artwork

The 283 installed entries include 46 additions. The [nine formations and six cuts](additions.png) separate broad geology from material-specific supporting faces. The [13 ground plates](wear.png) supply patches of wear, broken paving, roots and surface transitions. The [18 architectural and ship plates](structure/compositions/structural-plates.png) include surviving, breached and fallen masonry. The original masters, prompts and packing notes stay outside the application.

[Karst](../illustrated/karst.md) · [Fractures](../illustrated/fractures.md) · [Fieldwork](../illustrated/fieldwork.md) · [Underprints](../illustrated/underprints.md) · [Old stone](../illustrated/oldstone.md) · [Observatory](../illustrated/observatory.md)

## Coverage and regression checks

- The final survey includes 75 catalog entries, five material fixtures and two height studies. It uses medium daylight at seed 32, a larger dim scene at 49 and darkness at 106. There are 246 deployments at two camera settings, or 492 paired captures. Every participant had a legal move in these deployments.
- The 16 scored scenes add 384 paired captures across desktop and phone layouts at 50%, 65%, 100% and 175%. The separate height viewer has 72 paired captures. The composition study includes 168 further deployments after selection. Six had a figure screened from every other actor by cover at spawn. See the [seed list and placements](structure/compositions/README.md).
- Playwright exercised offline saves, public visibility, travel, reduced motion, release and recovery, area playback, manual resolution, undo and reconnect. The browser review included a five-hero League expedition. Early corner stacking changed cover on a spell line. League now keeps rolled obstacle positions and exit numbering. Comparing six shape rolls, three exit counts and 128 seeds per combination to 99d5b319 found matching tactical tokens in all 2,304 rooms, excluding the visual scenery and surface fields.
- Existing saves retain their positions. Generate a new encounter to see the composition changes. The [score notes](review.md) describe close labels at low zoom and narrow trench limits. Measurements used Chromium emulation. The [phone timing sample](performance.md) includes a slower response to keyboard movement under heavy CPU throttling.

## Reproduction

Run the following from the root with a built web app. Use a distinct STUDY directory per pass. The original survey of the 75 catalog entries uses the same command without GM_HILL. The revised survey adds seven fixtures. The commands below capture the final build and the two viewport series. Run the separate [height](elevation/README.md), [composition](structure/compositions/README.md) and [motion](living/README.md) studies for the alternatives.

```powershell
$env:GM_PAIRED='1'
$env:GM_HILL='1'
$env:STUDY='hill-final'
node scripts/player-art/environment-review.mjs '.' 3
$major='^(cave|iceCave|shoreCut|clearing|woods|crossing|snowStreet|sailingShip|tavern|dungeon|ruinedKeep|shopWorkshop|terraces|collapse|torchlight|shoals)$'
foreach ($view in 'phone','desktop') {
  $env:GM_MATRIX=$view
  $env:STUDY="hill-$view"
  node scripts/player-art/environment-review.mjs $major 3
}
Remove-Item Env:GM_MATRIX
node scripts/player-art/environment-sheets.mjs hill-final
```

For the historical comparison, set REVIEW_ROOT to a separately built 99d5b319 checkout. Capture the catalog without GM_HILL into hill-before. With GM_HILL set, capture the same catalog and five original material studies into hill-base, excluding heights and trenches. Capture just shoreCut, collapse, terraces, shoals and torchlight into hill-check. Use seed 32 for these three runs. Clear REVIEW_ROOT before resuming work on the revised build.

```powershell
$env:VERIFIED_BASE='1'
node scripts/player-art/environment-sheets.mjs hill-before hill-final
node scripts/player-art/environment-sheets.mjs hill-check hill-final
Remove-Item Env:VERIFIED_BASE
```

The optional GM_MATRIX mode of the sheet script also expects the intermediate hill-cuts frames for collapse, shoreCut and terraces. [The archived comparison](relief.jpg) preserves that development step. The three dedicated height alternatives can be regenerated directly from the installed source.
