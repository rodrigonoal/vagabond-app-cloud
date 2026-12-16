---
name: diorama-quality-assurance
description: Validate Vagabond diorama generation, tactical play and actual screenshots before accepting environment work.
---

## Perspective reference

Compare the [paired tavern](../../../docs/sprite-studies/production/environment/perspective/index.html), the [original scale study](../../../docs/sprite-studies/production/environment/perspective/scale-before.jpg) and the [registered scale study](../../../docs/sprite-studies/production/environment/perspective/scale-after.jpg). Keep the camera, grid bounds, seed, ambient, sources and roster fixed across each pair. Verify opposing seats, ground contact, shadows and both mattress dimensions. Run `node scripts/player-art/environment-perspective.mjs` and the gm-furnishing and gm-natural-light tests. See [reproduction steps](../../../docs/sprite-studies/production/environment/perspective/README.md).

# Prove the preset in GM Desk

Follow the [navigation checks](../../../docs/navigation-ux/README.md). At 1024 × 640, zoom and pan before selecting the same actor from the map and roster. Check the visible map rectangle and camera offsets again after changing HP and opening Ambiente. Verify Escape returns focus. Use Ferramentas do mapa on touch screens. Test Exibir aos jogadores and Visibilidade separately and confirm private markers stay private.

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

## Procedural locations

Run the paired offline survey with `node scripts/player-art/environment-review.mjs` after the production build. Inspect at least ten seeds at multiple sizes for every environment, populated and empty. Check orientation, clipped roofs, entrance access, furnishing density, distinct structures, large bases, collisions, movement, visibility and targeting. Use `node --import tsx scripts/player-art/environment-offline.mjs` for install, generation, edits and reload with network disabled. Revisit failures at the same scale.

Follow [the setting reference](../../../docs/sprite-studies/production/environment/laurewind.md). Use Laurewind by explicit selection, preserve generic fantasy, keep canon separate from proposals and leave the Seeker and Servant undefined. Distinguish public Fivefold sites, Sevenfold ruins, industrial hubs, rural buildings and ancient magical remnants.

## Readability and discoveries

Keep actors legible before adding scenery. Use purposeful areas with access, circulation and grouped furnishings. Choose hidden contents by context, reuse the official Vagabond catalog and tables, and identify procedural weights as generator settings. Keep secrets in the GM encounter and explicitly project revealed fields only. Generation must replay deterministically offline. Validate in the running application with both GM and player views.

Run tests/gm-discoveries.test.ts and the installed browser walkthrough with node --import tsx scripts/player-art/environment-offline.mjs --discoveries. Verify light and dark palettes on five materials, guide contrast and occlusion. Search empty scenery, edit, collect, disarm, reset, trigger on committed paths with turns and irregular bases, and reload offline. Inspect serialized player scenes and Live Table receipts with distinct accounts before and after reveals. Previewing a move, positioning a new pawn and editing terrain must never trigger a trap. Check the GM resolves effects and transfers items manually.

See [the review and implementation notes](../../../docs/sprite-studies/production/environment/discoveries/README.md).

## Monster silhouettes

Run the [directional monster review](../../../docs/sprite-studies/production/monster-directions/README.md) after changing actor projection, contact or occlusion. Inspect the original 42 midpoint cases, age variants, vertical swimmers and a ring of neighbours. Compare the same camera scale in both windows. Verify shadows and actual clickable cells separately from the artwork.

## Relief and light

Run tests/gm-relief.test.ts and tests/e2e/gm-relief.spec.ts. Compare the [paired relief study](../../../docs/sprite-studies/production/environment/relief/index.html) at equal zoom with the actors present and removed. Record several seeds per location, circulation with stairs or ramps, blocked and climbable edges, explicit jumps, large bases, correct selection above and behind changes in height and frame cost. Set GM_RELIEF_TIMINGS=1 in the offline survey to record warmed layout timings.

Test all three natural light settings independently of visual intensity. Follow a held torch and a bullseye through rotation, movement and stowing. Test a level-zero stage, a two-metre terrace, a four-metre ladder and a pit. Check both the climb cost and the landing height, vertical range, the absence of light behind a closed wall and radial falloff around an open source. Inspect Close diagonals, Near limits, overlap, dim patches, a ridge, a door and a moving fixture. Compare both windows after zoom and reload. Keep the GM overlay, unpublished markers and equipment details private. Confirm darkness never hides actors or changes rolls. Check that opening a door softens the transition at the aperture, that shadows point away from their sources and that moving a lamp updates both the shadows and the exact cell guide. Include the installed offline build in the reload checks.

## Approved environment catalog

Use the [consolidation review](../../../docs/sprite-studies/production/environment/consolidation/README.md) and its plate inventory. Run the pixel inventory, paired review at both scales and independent emission checks. Inspect seeds 32, 49 and 106 and the extra door, deck and workshop cases. Verify automatic horizontal and available vertical poses, public view parity and stable occupied cells in GM Desk and League.
