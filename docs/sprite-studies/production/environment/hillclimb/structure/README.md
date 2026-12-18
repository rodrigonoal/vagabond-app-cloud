# Structure and placement

The [survey](../README.md) shows the starting point at 99d5b319. In the first two comparisons the left column shows that build. The right column shows the structure pass with relief and lighting still in development. Both columns use seed 32 and a 900 × 520 GM viewport at fit, displayed at half size. Changes to the generated layout can move the party. Player projection and wide zoom were also checked in the paired browser run.

[Cave, woods, sailing ship and desert](cave-comparison.jpg) · [Connected rooms, ruins, bank and islands](connectedRooms-comparison.jpg)

## What changed

| Place | Read at the table | Layout and support |
| --- | --- | --- |
| Cave, connected caves, chamber, tunnel and choke | The old masonry floor and isolated snow and moss gave no sense of enclosure. The high far wall now recedes into darker stone with a broken low lip toward the viewer. | Vary the two sides independently around a continuous passage. Preserve requested shapes and entrances. Merge exposed rock across adjacent editable rectangles and reopen the face when a section is moved. Place mineral seams in the mass and smaller spires near the returns. |
| Woods and clearing | A gap leads through groups of trunks and crowns. A clearing leaves more space in its centre. | Reserve a winding track first. Alternate stands along the two shoulders, reuse oak and pine with low understory, and remove optional obstacles if they enclose a pocket. The canopy and peripheral grove occupy no extra squares. |
| Bank, crossing, islands and floods | A sand bank, meandering channel, three eroded islands, partly submerged stone chamber and open water have separate silhouettes. | Paint water first so props cannot create dry pinholes. Reeds require an adjacent wet square. Align a bridge across a through channel, even at a bend. A visible eddy keeps water under its full footprint. |
| Sailing ship and fishing boat | The rails converge at the carved stem. Broken reflections sit against the hull. The tender is beside the boarding plank. | Preserve helm, mast, hatch and deck lanes. Move the carving with the rail at the tip. Use rigging and cargo on the exposed deck, and fishing equipment on the smaller boat. The reflection never adds a token. |
| Rooms, ruins and desert | Connected rooms read as separate bays. A broken colonnade retains a surviving statue and worn central pavement. The desert opens between rocky shoulders with a collapsed court at one edge. | Start with the walls and passage, then group stores at the room corners. Keep the centre of the colonnade open. Use the existing arch and buttes as landmarks and cluster loose fragments near the ruin. |

## Plates

The [inventory](../../consolidation/plates.md) supplied the trees, coastal plants, ice mass, ship assembly and most furniture. The ice cave provided a useful test of enclosure. Its frozen rocks, the small moss boulder and masonry did not fit a dry unworked cavern. The [original transparent sheet](../../illustrated/karst.png) was illustrated with the built-in image generator using the [archived prompt](../../illustrated/karst.md), taproom, crossroads and the approved C reference. The offline packer separates slate midtones from warm crests to avoid stray magenta pixels.

![Installed PNGs in native pixels](karst-native.png)

Read each row left to right. Basalt, overhang and lode join across the far face. Rock lip and fault turn the edge, with spires inside. Moss slab, dripstone and talus provide separate boulders and falls. The camera and tavern registrations are unchanged. Existing saved scenery remains editable with its original IDs. Boards without an environment surface retain individual plates. Edited hulls with disconnected deck slices fall back to their individual parts.

## Review

Each pair below shows the same saved arrangement without and with the party. Rows use seeds 213, 337 and 523, respectively medium, small and medium requests. The ship recipe enforces its own minimum dimensions.

[Cave](cave.jpg) · [Woods](woods.jpg) · [Sailing ship](sailingShip.jpg)

The offline Chromium review used the built local app, its installed service worker and the ordinary save and reopen path. The ten development seeds were 32, 7, 19, 49, 81, 106, 13, 42, 64 and 97 across small through very large requests. The three extra rows use the same review with the seed list replaced. The first review exposed an invalid opening carrying both a surface and a scenery ID, repeated desert rows and bridges running along a bend. The affected families were checked again after correction.

```powershell
$env:STUDY='structure-review'
node scripts/player-art/environment-review.mjs '^(room|connectedRooms|irregularRoom|cave|naturalChamber|connectedCaves|choke|tunnel|partialFlood|flooded|islands|bank|crossing|woods|clearing|field|road|rocky|ruins|desert|mountainPass|iceCave|sailingShip|fishing)$' 10
npm test -- gm-environment-structure gm-architecture gm-tactical-draft gm-relief gm-furnishing gm-environment-boundaries
```

The structure tests cover 22 ordinary environments × 150 seeds with varying sizes and passage widths. They check connected non-wall cells, a reserve for actors, valid encounter data, bank support and complete flooding. Separate checks remove a wall from a bare cave, rotate a river and compare both vessels to the ends of their rails. Thirteen targeted browser cases covered composition, editing and publication for mountain pass, desert, sailing ship, fishing boat and ice cave.

The connectivity check counts swimmable cells as open. It does not guarantee a walking route for every large creature. The small forest and cave at 337 still crowd six figures. Vertical openings leave less wall available for tall faces. Older saves keep their original scattered props. Regeneration is required to see the new layout on those maps.

## Follow-up deployment check

The [next comparison](deck-comparison.jpg) shows woods 32, then the ship at 32, 49 and 106, before and after the late deployment review. The tree masks now expose ground under the boots without hiding the whole trunk. New vessel deployments prefer one dry square ahead of the feet of long bodies, including at the curved stern. This is a scoring preference so a small deck can still use the last row. Original manual placements remain in place. Both panes and both ship variants were checked at fit and wide zoom. The [portable sample](../../expedition/northern-route.json) reflects the revised generated party positions.
