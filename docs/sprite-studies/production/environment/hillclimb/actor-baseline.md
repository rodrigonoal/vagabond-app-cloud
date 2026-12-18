# Miniatures in the original locations

**Decision** — Keep all three approved character designs and their registered scale. Revise support, water interaction, selective occlusion and cast placement. The first visible problems occur after composition, when the map draws a figure against its surroundings.

## Reproduce the comparison

The source revision is `99d5b319`, with the PNG loader for the existing remains sheet enabled in `scripts/player-art/environment-review.mjs`. With a Node 24 production build, set `GM_PAIRED=1` and `STUDY=hill-before` and run `node scripts/player-art/environment-review.mjs "." 1`. The output is under `test-results-art/hill-before`. Each `<name>-32.jpg` contains the GM and public views side by side, each 900 × 520. The second framing has suffix `-wide.jpg`. Use the same pane and framing across revisions. Fit differs between panes. For example, the tavern boards measured 813 and 711 CSS pixels across at fit, 445 and 512 at wide.

All 75 baseline records use daylight and report zero directional casts at fit. The observations below come from visual inspection of representative pairs, with the terrain checked by replaying the seed and matching the serialized scene tuples. Coordinates are zero-based. The first cell of a multi-cell base identifies the token. All three heroes face east in these examples.

## Scale controls

The [tavern scale study](../perspective/scale-after.jpg), [C study](../../../v2/assets/C-art.png), [Dwarf heads](../../illustrated/dwarf-clans.png), [Orc sheet](../../illustrated/orc-clan.png) and [travelers](../../review/travelers/travelers.png) establish the outline, compact silhouettes and palette. The [party fixture](../../../../../tests/fixtures/gm-expedition.ts) pins every color and option.

| Figure | Source and distinguishing options | What to keep visible |
| --- | --- | --- |
| Bran | [Dwarf](../../source/dwarf.png), masculine, tied hair, braided beard, vest, sword | The gap between sword and face, both boots and the wide low stance |
| Fia | [Human](../../source/human.png), feminine, braids, scar, scarf | The gold braids against pale floors, the scarf ends and the two separate boot tips |
| Nim | [Centaur](../../source/centaur.png), masculine, crop, trim beard, medium armor, bow | The pearl mane and tail, distinct hooves and the reach of the bow over a 1 × 2 base |

The camera projects a row at 0.58 of a column. The live diorama uses a 1.17-cell canvas span for these figures. Retain the full upright height through masking. A raised sword or a high crest must never move the soles.

## Findings in the paired frames

| Frames | Observation and comparison criterion |
| --- | --- |
| [Tavern, woodlandCamp, woods](hill-before-60.jpg) | The tavern keeps Bran between the long table and the door, Fia clear of the rug and Nim in front of the counter. Their boots and hooves read against quiet wood in both views. The camp keeps Bran legible beside the fire. In woods the whole pine below Bran and broadleaf tree near Fia become translucent, including their bases. At wide zoom the trees almost disappear. Preserve the trunks and clear only the overlapping crown. |
| [Bank, crossing, cave](hill-before-0.jpg) | At the bank Fia stands on dry sand at (10,6). At the crossing Bran at (10,3) occupies water where the bank curves through his feet. Both read as dry. The crossing needs a local waterline consistent with the final shore mask. In the cave the oversized rock group above Bran competes with his face and weapon. Nim at (11,8) loses contrast against faded stone and pale spikes. Compare the fine ink on his tail with the thick dark contour around the adjacent boulders. |
| [Flooded, forest, iceCave, dungeon](hill-before-15.jpg) | In flooded Bran (10,3), Fia (10,6) and Nim (11,8) all stand fully above blue water. Both of Nim's cells are wet. No water crosses a boot or hoof. In forest Bran stands on raised earth at (4,4) and merges with brown roots at his sword side. IceCave places Fia on a difficult tarn (4,7) and Nim on ice (3,9). Keep a slushy patch visually distinct from swimming. Dungeon preserves Nim's full body beside a door and distinguishes both smaller heroes against barred stone. |
| [SnowStreet, sailingShip, shopWorkshop, ruinedKeep, seaCave](hill-before-45.jpg) | SnowStreet puts Bran (4,5) over a trolley on timber trim. The cart competes with his beard and hilt. Fia and Nim are on cobbles. A blanket snow mask would affect all three incorrectly. On the ship Fia (1,8) stands on level-one timber. Nim (3,10) visually straddles the front rail at wide zoom. Check the hoof line against the deck before adding reflections. The workshop, ruined gate and sea cave preserve the party's head silhouettes beside tall props. |

## Rendering checks

- `apps/web/src/art/map-fit.ts` registers player feet on a constant baseline. The aquatic creature waterline there is a pose registration. Sample the actual supporting material separately for every actor. Preserve dry contacts on bridge decking, ice and raised timber.
- `apps/web/src/sheet/gm-diorama.css` already gives single-cell characters paired contact lobes at 91% of the marker height. Nim uses centered ink plus an ink-radius offset. In `GmSceneArt.tsx` the contact map is populated for monster poses and furniture. The fallback in `GmLighting.tsx` starts a cast at 91% of the whole base height. For centered figures check the cast against the actual hoof line, including horizontal multi-cell bases. The daylight frames cannot demonstrate cast alignment.
- In `GmSceneArt.tsx`, a bounding-box overlap can fade a whole upright. `GmSceneryArt.tsx` then reduces both the painted prop and its contact opacity. Keep the unoccluded trunk and its shadow intact and derive any cutaway from actors visible in that view.
- The archived [dark tavern](../consolidation/tavern-106.jpg) and [temple](../consolidation/temple-106.jpg) show separate blue and amber flames at the hands of Bran and Nim. Preserve the existing hand-point calculation through any visual displacement. Recheck both facings, held and stowed lights, and dim and dark movement on current builds before acceptance.

This baseline covers environmental integration. It changes no art and grants no collection approval. It does not establish flight, swimming depth, movement quality or mobile performance.
