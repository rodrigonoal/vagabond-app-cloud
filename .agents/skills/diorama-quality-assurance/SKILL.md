---
name: diorama-quality-assurance
description: Validate Vagabond diorama generation, tactical play and actual screenshots before accepting environment work.
---

# Prove the preset in GM Desk

Run `npm test -- gm-expedition gm-tactical-draft gm-tavern`, then `npx playwright test gm-expedition gm-diorama gm-tavern --workers=1`. Run `npm run build` and the asset check before delivery.

Inspect a chosen benchmark plus five seeded boards populated with heroes and bestiary opponents at gameplay zoom. Compare the tavern at equal scale. Exercise entrances, routes, large bases, movement, collision, targeting, sight lines, spell placement, manual editing and save/reload. Inspect the floor at edges and behind props. Record seed, version, roster, defect, changes and equal-scale captures in docs/sprite-studies/production/environment/. Repeat after fixes. Passing checks alone cannot approve a visual change.

On Node 24, use `npx playwright test gm-expedition -g snowStreet --workers=1 --trace off`, substituting your ID. Use VAGABOND_E2E_PORT if the default port is busy. The suite discovers every registry key. Choose a benchmark seed distinct from 7, 19, 49, 81 and 106. Seed 106 uses a four-square dragon. Keep the first required asset a selectable upright prop for the mirror/reload check. The fixture also publishes a TL-budgeted preview. Review the actual PNGs in test-results, including the selected benchmark, and save evidence under docs/sprite-studies/production/environment/. Watch for disconnected floor pockets, steps hidden by overlay sorting, a missing rail over a water tile, or a name touching a tall head.

Check landmarks against the deployed actors. In woodlandCamp, a legal spawn hid the entire fire at seeds 32 and 81. Review the same seed after moving an anchor, then revisit the other five boards. Compare the selected figure on both sides of the tallest obstacle. See docs/sprite-studies/production/environment/expedition/woodlandCamp.md for the two views and the original failures.

For an adventure archive run `npx playwright test gm-titio --workers=1 --trace off` or follow its importer pattern in a clean browser context. Never import into a live campaign for review. Check every populated map, including alternative states, at fit zoom. A mast can completely hide a creature on another row, even across a water channel. Look at floating figures separately because some ink extends below the waterline. Verify the 3 × 3 routes, sealed edges, hidden trap markers and backup round trip with `npm test -- gm-titio`.

## Three independent review decisions

1. **Artwork** — Check native transparency, outline, contact, palette, texture contrast and relative scale against the tavern. Review both isolated and joined plates.
2. **Composition** — Run `npx playwright test gm-composition --workers=1 --trace off`. Compare the old and new seed 32, then the five other seeds. Use the same viewport, zoom, camera and roster per pair. Remove the actors from the saved plan for the matching empty view. Require at least three distinct alternatives in structural geometry. Look for the approaches, landmark, contextual groups and a legible boundary between playable ground and surroundings.
3. **Tactics** — Run `npm test -- gm-composition gm-expedition` and the existing interaction studies. Check dry and wet routes separately, deployment and sight around corners, large bodies, marker editing and reload. Confirm the artwork has no hit targets of its own.

Use the [paired comparison](../../../docs/sprite-studies/production/environment/composition/index.html) and the [failure notes](../../../docs/sprite-studies/production/environment/composition/README.md). For example, reject the [old docks](../../../docs/sprite-studies/production/environment/composition/original/frozenDocks-32.png) even if all rules pass. Compare the [corrected quay](../../../docs/sprite-studies/production/environment/composition/refined/frozenDocks-32.png) at the same scale. Repeat all affected views after a correction. Record each decision separately.
