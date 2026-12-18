# Working rooms and winter ground

[Compare the 29 adventure boards](../titio/comparar.html) · [Import guide](../titio/README.md) · [Earlier composition study](../composition/index.html)

## What changed

The two [quarters](../illustrated/quarters.md) and [keepsakes](../illustrated/keepsakes.md) sheets add 25 independent props. The original masters are [here](../illustrated/quarters.png) and [here](../illustrated/keepsakes.png). The offline packer and inventory check pass for 159 plates. The first 134 manifest entries match the earlier version. Select **Objetos do mapa** and search for **molhado** to find both shallow terrain markers. They cover two cells and use the standard difficult terrain cost. A wet patch does not extend an aquatic route.

Judge a cluster by the work someone can do there. The bell house has a winding station and a sheltered writing corner. The pantry has a flour counter across from the washstand. The carpenter has timber beside the first bench and broken toys between the beds. The dormitory has mail and linen near the bunks. Short screens leave openings on the main route. In the boiler room the pipes join the appliances, and meltwater gathers beneath the gauge. The sea channel, submerged beds, stairs, closed and open wall states and original enemy counts remain in the archive.

## Review

Each strip pairs the empty and occupied boards for seeds 32, 7, 19, 49, 81 and 106. Review at 1720 × 1180 using fit zoom in **Diorama**. Reproduce the full-size captures with `npx playwright test gm-composition --trace off --workers=1`. The current versions change the generated layout for some seeds. Existing saved encounters keep their original markers.

| Recipe | Review cue |
| --- | --- |
| [Frozen shore v2](ls-frozenCoast.png) | Fishing tackle stays above the waterline. |
| [Sea cave v2](ls-seaCave.png) | Meltwater and loose stone occupy the banks. |
| [Snowy lighthouse v2](ls-snowyLight.png) | Wood store and bench flank the stairs. |
| [Beacon room v2](ls-lightRoom.png) | The keeper has a desk and a wash area on opposite sides. |
| [Workshop v2](ls-sweetWorkshop.png) | The service counter returns along the bench. |
| [Market v3](ls-snowStreet.png) | Product displays hug the market frontage. |
| [Docks v3](ls-frozenDocks.png) | The catch and rigging occupy different piers. |
| [Ship v3](ls-sailingShip.png) | A line reel and rope mark the working deck. |
| [Camp v3](ls-woodlandCamp.png) | Cooking, bedding and fuel surround the shared trail. |
| [Ice cave v3](ls-iceCave.png) | Slush follows the pool, with debris near the low wall. |

The initial dry-route sweep found sealed pockets on the shore, ship and street. A crystal and a ledger became decorative, and the trolley can be crossed at a cost. Rechecking 550 seeds for each recipe and both seasonal variants found no disconnected dry floors. The authored boards now check connectivity separately. Extending rear cliff footprints removed unreachable strips. Moving the screens kept the beds visible, and adjusting the wood store reopened the corner in the boiler room.

The approved tavern generator produced identical saved markers at five reference seeds. The older screenshot bank predates the full-stack miniature merge. A small number of rendered pixels differ in those captures. Keep the original tavern reference bank for historical comparisons. The separate Christmas inn uses extra markers.

The targeted run passed 377 tests. The browser review passed 41 environment checks and five import, bestiary and terrain checks. A second capture of the workshop followed a development reload, and the final import study was repeated after the last placement changes. The production build passed with a bundle size warning.
