# Diorama review

Open [the current comparison](extensions.html) in a browser. Each of the 14 environments has three seeds and a wider view. The earlier [shadow gallery](index.html) records the first visual pass. The gallery, capture sheets and painted master stay outside the web bundle. This gallery records the former nine illustrated backgrounds. See [the revision](extensions.html) for the current terrain extensions. Custom underlays keep their own background. For a neutral surround, use **Map labels → Neutral diorama background**. The player view gets its theme from disclosed scenery and surfaces. Hidden objects do not determine the public surroundings.

## Surroundings

The shared floor patterns continue beyond a thin tactical boundary. Only perimeter runs receive extensions. Curves join riverbanks and trails, straight edges continue planks and rails, and a two-axis fade settles into dark neutral. Foliage and rock groups use the same registered artwork as the board. The visual margin has no markers, lights, hit targets or scrollable area.

| Removed illustration | Current treatment |
| --- | --- |
| Forest | Muted trees and shrubs around paths. Swamps use mangroves and reeds. |
| Cavern | Continuous bedrock with sparse outcrops and ice where appropriate. |
| Tavern | Neutral around enclosed rooms. |
| Station | Only tracks that reach the edge continue. Car interiors stay neutral. |
| Sea | Water carries across the boundary with the same texture coordinates. |
| City | Neutral around urban blocks. Continuing individual garden strips suggested extra streets. |
| Snow | Paths and snow continue outward with scattered conifers. Coastal water continues separately. |
| Desert | Uninterrupted sand with sparse sandstone spires. |
| Temple | Neutral around halls. Open shrines use the actual outdoor surface. |

The old horizon atlas remains in this review folder only. The gallery pairs the same board size, relief, roster and lighting on both sides. Some older captures predate the wardrobe update. Set `GM_REVIEW_ZOOM_OUT=2` for the wider captures.

## Matched captures

Choose a forest, cave, tavern, station or ship and one lighting condition. All four frames of each comparison use a 900 × 520 crop after fitting the same board. The first records the renderer before the contact and outline pass, after the terrain pass. The second isolates the contact changes on a solid surround used only for review. The third uses the illustrated horizon. The fourth uses the game's neutral setting. The separate composition comparisons use the earlier terrain baseline.

The passive pale rim came from CSS on the sprite canvas. The approved Dwarf illustration and original isolated sprite retain their dark contours. The apparent second shadow under Nim in forest 106 belonged to the faded stump. The fix reduces its contact along with the plate. Split contacts, narrow plinths, trunk bases and anatomy anchors replace the shared broad ellipse. No player source layers, fitting or poses changed. The [painted horizon master](backdrops.png) and [brief](prompt.md) are the sources for the new scenery.

## Review runs

- The gallery shows 74 environments including the snow and fishing variants. Seed 32 retains generated relief. Seed 49 tests level +2 in dim light with one torch. Seed 106 tests level −1 in darkness with two torches and a young dragon. Only the test copies receive these adjustments.
- Ten seeds per environment produced 740 pairs with and without figures. All boards generated. The movement probes found zero stranded actors or wall overlaps. The median of the 74 per-environment warm relief render and layout samples was 4.5 ms compared with 4.7 ms in the earlier run. These local Chromium timings exclude paint and asset decoding.
- Browser checks cover closed and open doors, moving lights, shadows, stairs, an elder dragon across a ledge, zoom, touch input, the public hex grid and switching the GM to Tactical. The public window stays in Diorama. Offline checks cover editing, inspection, movement and persistence.

## Reproduction

From the repository root with a production build, run the following PowerShell commands. Capture directories are under `test-results-art`. The neutral run also writes the solid surround comparison.

```powershell
node scripts/player-art/environment-catalog.mjs --check
node scripts/player-art/environment.mjs --check
node --import tsx scripts/player-art/environment-offline.mjs
node --import tsx scripts/player-art/environment-offline.mjs --discoveries
$env:STUDY = 'pairs'
$env:GM_RELIEF_TIMINGS = '1'
node scripts/player-art/environment-review.mjs '.' 10
Remove-Item Env:GM_RELIEF_TIMINGS
$env:GM_COHERENCE = '1'
$env:STUDY = 'context'
node scripts/player-art/environment-review.mjs '.' 3
$env:GM_NEUTRAL = '1'
$env:STUDY = 'neutral'
node scripts/player-art/environment-review.mjs '^(forest|cave|tavern|railStation|sailingShip)$' 3
Remove-Item Env:GM_NEUTRAL, Env:GM_COHERENCE, Env:STUDY
```
