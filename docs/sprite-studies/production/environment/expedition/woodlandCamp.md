# Woodland campsite

See the [v3 campsite study](../furnishing/ls-woodlandCamp.png) and the [snowy version](../titio/map-2-4.png). The [v2 study](../composition/README.md) records the original clearing. Select **Acampamento nevado** in the tactical generator to switch to snow.

## First version

The generator lists **Acampamento na floresta** and **Woodland campsite** under the same key, `woodlandCamp`. Its minimum size is 14 × 11. The background is grass. The existing woodland and crossroads sheets supply the trees, bushes, rocks, stump, log, tents, campfire and sacks. Crates and barrels are alternative supplies. No new artwork was needed.

The two tents flank the northern entrance. The layout seed sets the side of the fire and log and staggers the southern trees. The detail stream picks supplies, rocks or stumps, and optional berry bushes. Bushes cost extra movement. Upright obstacles, including the fire ring, use the standard blocking role. The two middle columns and a crossing below the fire stay clear for large bases. The shared planner skips optional pieces that cannot fit. The draft judge rejects an incomplete new camp or a disconnected layout and reports `no-layout` if no candidate qualifies.

## GM Desk review

Use the expedition fixture at 1720 × 1180 with the diorama fitted to the map. Bran, Fia and Nim face a bandit, archer and thug. A young dragon replaces the thug on seed 106.

In the [first benchmark](initial-woodlandCamp-32.png), the bandit covered the flame and the pine trunk met the tent poles. Seed 81 also hid the flame. Moving the fire one square toward the central approach and offsetting the pine separated the silhouettes. The [first seed 49](initial-woodlandCamp-49.png) placed a berry bush behind the thug’s head. Keeping the northern bushes on the outermost columns gives actors room at small and medium sizes. Compare [seed 32](woodlandCamp-32.png) at the same scale with the [tavern reference](../refinement/seed-32.png). Other medium boards use [7](woodlandCamp-7.png), [19](woodlandCamp-19.png), [49](woodlandCamp-49.png), [81](woodlandCamp-81.png) and [106](woodlandCamp-106.png).

The seed 32 [small](woodlandCamp-small.png) and [large](woodlandCamp-large.png) maps measure 14 × 11 and 19 × 15. On the 16 × 12 benchmark, Nim was positioned in adjacent free cells [behind](woodlandCamp-behind.png) and [in front of](woodlandCamp-front.png) the western tent for selection checks. The tent fades behind the selected figure only when necessary. The movement overlay, name and feet stay readable.

## Checks

Node 24.24.0. The expedition, tactical draft and tavern domain suites passed 57 tests, including 160 geometry seeds for this recipe, replay, legal movement, collision, sight, targeting and spell coverage. A separate seed 106 check produced valid saved encounters and legal dragon moves for every combination of four sizes and four arrival sides. Type checking and the production build passed. The catalog verified all 104 plates. The offline packer matched all PNGs and flagged the CRLF checkout of the manifest. The generated LF manifest matched the Git blob byte for byte.

Playwright verified movement highlights, mirrored tent persistence, a saved spell overlay and publication through the TL preview. The full browser run passed 18 of 19 tests. The tavern sprite load timed out and passed on rerun alongside both final campsite tests.
