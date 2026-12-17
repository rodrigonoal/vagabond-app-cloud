# Environmental composition study

[Open the interactive comparison](index.html) to slide between earlier and selected layouts. The viewer works locally alongside the four JPEGs.

The [previous scenes](before.jpg) record the starting layout at fit. The four comparisons below replay the geometry from each design pass with the same current material and relief renderer. Read **A and B across the top, C and the selected treatment across the bottom**. Open an image at full size for the 900 × 520 GM panes.

| Site | A | B | C | Selected |
| --- | --- | --- | --- | --- |
| [Ruined Keep](ruinedKeep.jpg) | Fragments outline a court. A dark platform floats beneath a gap. | Towers flank a breached curtain wall. The missing return leaves an isolated tower at the left. | An offset approach links the open arch to a broken court. A collapsed wing opens a second attack route. | Bring the low courses from the surviving tower up to the gate. Retain the breached flank and space the columns farther apart to separate their capitals. |
| [Seer's Shrine](seerShrine.jpg) | An unrelated corner landing diverts attention from the owl. | A radial court surrounds a compass inlay. The owl shares a raised landing with the armillary sphere. | A sheltered observation niche closes the far end. Two pairs of blue posts lead from a moon dial past the compass to the owl. | Keep the niche, two scales of inlay and open sides. End the outer paving at the rear wall. Reduce the column width and retain an unoccupied central approach. |
| [Seven Shrine](sevenShrine.jpg) | A shell of scattered rubble surrounds a patch of paving. | The ring and a broken pavement medallion establish the axis. Collapsed drums lie to either side. | A fallen head and a breached parapet indicate the scale of the former structure. Trees and windfall encroach on the perimeter. | Keep the asymmetric rear wall and frame the ancient ring with collapsed stations. Expose old masonry through vegetation. Leave the plinth unlit. |
| [Sailing ship](sailingShip.jpg) | The curved bow works well. The quarterdeck, winch and wares read separately. | A timber deck carries the stern and helm above paired stairs. Lashed casks join the cargo hatch work area. | A furled intermediate yard, larger cargo group and second cabin produce a tall merchant vessel. The cabins compete at the stern. | Keep a single stern and the deeper hull. Put spare sail and casks on the trading vessel. Keep the low tender and the open path around the hatch. |

## Evaluation

Each row reports a design judgment at normal scale. Scores run from 1 to 5. A 3 means the cue is present but competes with nearby objects. A 5 means it reads immediately at normal zoom. These are visual judgments by the implementer. No player preference study was conducted.

| Site and pass | Designed layout | Purpose | Figure contrast | Grounding | Natural variation | Combat clarity | Exploration |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Keep A | 2 | 3 | 4 | 2 | 2 | 4 | 2 |
| Keep B | 4 | 4 | 4 | 3 | 3 | 4 | 4 |
| Keep C | 4 | 5 | 4 | 4 | 4 | 3 | 5 |
| Keep selected | 5 | 5 | 4 | 4 | 4 | 4 | 5 |
| Seer A | 2 | 3 | 4 | 2 | 2 | 4 | 2 |
| Seer B | 4 | 4 | 4 | 4 | 3 | 5 | 3 |
| Seer C | 5 | 5 | 4 | 4 | 3 | 4 | 4 |
| Seer selected | 5 | 5 | 4 | 5 | 3 | 4 | 4 |
| Seven A | 2 | 2 | 4 | 2 | 2 | 4 | 2 |
| Seven B | 4 | 4 | 4 | 4 | 3 | 5 | 3 |
| Seven C | 5 | 5 | 3 | 4 | 4 | 4 | 5 |
| Seven selected | 5 | 5 | 4 | 4 | 4 | 4 | 5 |
| Ship A | 4 | 4 | 4 | 3 | 3 | 4 | 3 |
| Ship B | 4 | 4 | 4 | 4 | 3 | 5 | 4 |
| Ship C | 4 | 5 | 3 | 4 | 4 | 3 | 4 |
| Ship selected | 5 | 5 | 4 | 4 | 4 | 4 | 4 |

B leaves the most open floor in both shrines. C supplies the more legible function and approach, at a cost in space around the peripheral posts. The selected designs keep both routes past the shrines. The ship has a shorter clear stretch along the far rail on a trading voyage. The Seer court is still formal and repeats a deliberate bilateral pattern. The unassigned traditions remain undefined. The Seer is a proposal, and the archaeological Seven remain distinct from the civic Five. See [Laurewind](../../../laurewind.md).

## Construction and visibility

The builder chooses the layout from the shape stream and uses a separate detail stream for furnishing. The existing condition selects the degree of loss, surviving stations and state of cargo. The exposed pieces convey the history. The renderer infers weathering from the markers visible in that pane, so hidden equipment and GM-only discoveries contribute no wear. Moving or removing a visible piece recalculates its contact. There is no new persisted encounter field.

The reusable groups cover the tower and its broken return, colonnade, fallen pier and loose stones, eroded court and approach, sky observation terrace, clustered grove and cargo hold. The same groups or plates carry over to smaller ruins, magical and continental ruins, the larger temples and the damaged road. Forest stands use variable numbers of trees and alternate species near clearings. Temple wall cores now use the illustrated masonry cap, including the two deep southern wings that appeared black during review.

The terrain generator locates the actual supporting landmark before placing its stair landing. Explicit climbs and maps without an intact landmark retain the general platform search. Painted overhang never expands occupancy. Existing saves preserve the authored positions. The [example archive](../../../expedition/northern-route.json) contains the newly generated ship.

## Plates

The [catalog](../../../consolidation/plates.md) had the owl, seven-socket ring, colossus, ivy arch, fluted pillar, small broken wall, two rigged masts, hull and rails. It lacked a compatible set of breached towers and curtains, a fallen column, a celestial niche and large circular inlays. The illustrated masters use the taproom, crossroads and C reference. The offline packer maps lavender-tinged masonry to the muted slate palette. Each packed object has a bilingual manual picker entry and editable physical footprint.

[Old stone original](../../../illustrated/oldstone.png) · [Prompt](../../../illustrated/oldstone.md) · [Observatory and vessel original](../../../illustrated/observatory.png) · [Prompt](../../../illustrated/observatory.md)

![Native installed plates](structural-plates.png)

Read left to right, then top to bottom. The first nine plates show intact, damaged and lost masonry. The last nine show the niche and steps, paving and deck equipment. The extra cabin remains available as a manual stern alternative.

## Verification and replay

Seed 32 uses medium size, standard separation, Bran, Fia and Nim against a bandit, archer and thug. The maps stay 20 × 16, 18 × 16, 18 × 16 and 20 × 14 respectively. All four passes keep daylight with zero local emitters. Both windows use the regular square grid with 0.58 projection. In each GM comparison the grid spans 756 pixels at 85% zoom with tactical lines hidden. Positions are generated against each layout. Every one of the 16 boards had six mobile figures, each with a sightline to at least one other figure. The [paired GM and public check](paired.jpg) shows the selected scenes in the same order. The public window uses its own fit calculation, so its physical pixel scale differs from the GM comparison.

The four fixture folders contain compressed disposable generated encounters with discoveries omitted. They are study data outside the application. After building the web app, run this from the repository root in PowerShell.

```powershell
$env:GM_FIXED_ZOOM='0.85'
foreach ($pass in 'a','b','c','final') {
  $env:GM_REPLAY_SCENES="docs/sprite-studies/production/environment/hillclimb/structure/compositions/$pass"
  $env:STUDY="composition-survey-$pass"
  node scripts/player-art/environment-review.mjs '^(ruinedKeep|seerShrine|sevenShrine|sailingShip)$' 1
}
Remove-Item Env:GM_REPLAY_SCENES
Remove-Item Env:GM_FIXED_ZOOM
```

For a new capture, set `GM_RECORD_SCENES=1` with a fresh `STUDY`. The rehearsal uses the installed offline app, saves and reloads a disposable board and checks foreground movement, collisions, local sources and projected assets. The permanent structure tests also exercise 64 sparse and dense generations for each of the four focal stair landings.

After selection, the offline review checked seeds 587, 653, 709, 811, 883, 947, 1051, 1087, 1213 and 1301 with normal or dense furnishing, followed by 1362, 1425, 1506 and 1575 with sparse furnishing. Requests ranged from small to very large while respecting preset minimum sizes. The study also covered forest, storm road, both larger temples, continental ruins, magical ruins, ordinary ruins and fishing. All 168 drafts reopened with no immobile actors. Cover hid all other actors from one figure on ships 709, 1087, 1362 and 1506 and in Seer temples 1362 and 1506. Each could still move.

[Keep and Seven sparse pairs](ruinedKeep-sparse.jpg) · [Seer and ship sparse pairs](seerShrine-sparse.jpg). Each location occupies two rows. Read each pair left to right, empty then deployed, in the four sparse seeds listed above.
