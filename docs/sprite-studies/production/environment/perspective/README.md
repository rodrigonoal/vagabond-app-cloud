# Environmental perspective

[Plate decisions](catalog.md) · [Approved source sheet](../illustrated/orthographic.png) · [Companion views](../illustrated/aspect.png) · [Reference board](index.html)

## Camera and scale

Use the GM Table camera in `GmSceneArt.tsx`. One grid column is one unit wide and a row occupies 0.58 units on screen. Uprights retain their height. The long and short tables in the first two cells of the [approved sheet](../illustrated/orthographic.png) define the top plane. Keep opposite edges parallel. Preserve the width of the far edge. Take the thickness of the apron and the length of the legs from the same reference on both axes.

![Dwarf, human and centaur beside the approved tables and beds](scale-after.jpg)

Bran is a dwarf, Fia is human and Nim is a centaur. Review the short end beside Nim, the chair seats beside Bran and the serving counter across the room. The bed on the left shows the pillow, blanket, side rail and feet. The one on the right shows the same mattress from its foot. The fixture adds two beds and a bench to a disposable copy of seed 32 and removes the enemies. The regular tavern preset retains its original layout. [Compare the original furniture](scale-before.jpg).

| Reference | Registered dimensions in cell widths | Check |
| --- | --- | --- |
| Plain table | 1.76 across, 0.81 at the end | Plank edges stay parallel above a visible apron. |
| Bed | 1.60 across, 0.88 at the end | Both mattress faces measure about 1.26 × 0.72 in floor units. |
| Chair | 0.45 front, 0.46 rear, 0.51 profile | The back is behind the seat. The full height stays within 0.65–0.67. |
| Barrel | 0.63 across | Keep the contact under the lower hoop. |
| Joined counter | 2.045 across each two-cell run | Match top edges and leave the work aisle behind the bar. |

Measure the mattress between posts. In the 76 × 51 side view it spans 60 × 20 pixels. The 42 × 72 end view gives 34 × 35 pixels. Multiply by display width divided by native width, then divide just the receding dimension by 0.58. The two measurements agree within 0.03 cell. The nearest post, sheet hem and foot rail stand upright.

## Direction and contact

Use the four chair views and the two table axes on the [reference board](index.html). For staggered dining groups, pair opposite seats across the table before resolving another adjacent surface. In [tavern seed 49](tavern-49-after.jpg), the lower right chairs belong to different tables. Desks and workbenches turn adjacent chairs toward the work surface. Wall-backed furniture faces the aisle. Cutaway doorways follow the wall run and keep the open threshold clear. Tents face the nearby fire. A side-facing stair uses its own profile with the high end on the upper surface.

Use the bottom center of the illustration for upright contact. The standard contact line is 91% down the projected footprint. Move the contact and cast origin with the seat. Check both the base and the silhouette behind it on raised surfaces. Floor details and illustrated treads have distinct projection rules. Only a genuinely flat surface should receive the floor compression.

## Review and reproduction

The catalog records every original plate and the newly registered views. Seven original PNGs changed. The other 216 keep their original bytes, including five whose placement or visible orientation was adjusted. The new views share their parent's identity, occupied cells and publication rules.

- Compare isolated sources with the reduced [native plates](index.html). Keep the original palette, ink and density. The second row of the source sheet has tapered edges. Use the packed bar and bench to judge those edges. Their offline registration corrects convergence before reduction.
- Check empty and occupied versions of the same room. Follow the front feet of the furniture, the small contact shadows, the wall direction, the door threshold and the clear lane. Review the original and revised lighting separately on matched scenes.
- Run the commands below from the repository root with Node 24 and the isolated player-art dependencies. The regular survey uses seeds 32, 7, 19, 49, 81, 106, 13, 42, 64 and 97. Use separate study directories for each revision. The lighting survey pairs seeds 32, 49 and 106 at three zoom levels and includes the light configuration and grid bounds in its reports.

```powershell
node scripts/player-art/environment.mjs --check
node scripts/player-art/environment-catalog.mjs --check
node scripts/player-art/environment-perspective.mjs
npm test -- gm-furnishing gm-natural-light gm-relief gm-environment-boundaries gm-emission
npm run build
$env:STUDY='perspective'
node scripts/player-art/environment-review.mjs '^(tavern|shopWorkshop|railStation|railCarriage|university|alchemyLab|emberMarket|woodlandCamp|sailingShip|lightRoom|sweetWorkshop|temple|snowStreet|richDistrict|castleHall|industrialWorks|frozenDocks|circus)$' 10
$env:STUDY='scale'
$env:GM_SCALE='1'
node scripts/player-art/environment-review.mjs '^tavern$' 1
Remove-Item Env:GM_SCALE
$env:STUDY='illumination'
$env:GM_COHERENCE='1'
$env:GM_BOUNDARIES='1'
node scripts/player-art/environment-review.mjs '^(tavern|woodlandCamp|forest|swamp|oneTemple|temple|sailingShip|railStation|snowStreet|snowyLight|lightRoom|snow|mountainPass|iceCave|shopWorkshop)$' 3
```

With a deliberate catalog change, review differences before refreshing the inventory with `node scripts/player-art/environment-perspective.mjs --write`. Keep the measured edge tests and gameplay references in sync with the accepted sources.
