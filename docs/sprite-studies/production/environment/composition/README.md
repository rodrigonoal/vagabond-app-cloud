# Composing northern dioramas

Open the [comparison viewer](index.html) locally. Start at seed 32, clear **Personagens** to judge the empty location and restore it to check the silhouettes. The viewer cycles 7, 19, 49, 81 and 106 as well. Click either picture for native resolution. Compare with the [approved tavern](../refinement/seed-32.png).

## Visual decisions

Each row links the earlier failure, the accepted empty layout and its occupied twin. The second example uses a different seed.

| Location | Original 32 | Revised 32 | Second example |
| --- | --- | --- | --- |
| Camp | [Trees spaced around the lawn](original/woodlandCamp-32-empty.png) | [Tree clusters and worn approaches](refined/woodlandCamp-32-empty.png) · [party](refined/woodlandCamp-32.png) | [106](refined/woodlandCamp-106.png) moves a tent across the trail. Keep supplies at tent doors and seats within reach of the fire. |
| Cave | [Isolated formations](original/iceCave-32-empty.png) | [Continuous beds and a low cut face](refined/iceCave-32-empty.png) · [party](refined/iceCave-32.png) | [7](refined/iceCave-7.png) pushes the throat toward the first pool. The pool sits in a patch of ice. Fit the narrow side art to the projected height. Short repeated slices formed stripes. |
| Ship | [Broken rails and a stair-step bow](original/sailingShip-32-empty.png) | [Continuous sheer and a boarding gap](refined/sailingShip-32-empty.png) · [party](refined/sailingShip-32.png) | [81](refined/sailingShip-81.png) changes the deck taper. Rail ends must use the exact same section as the hull beneath them. |
| Harbor | [Holes in planking](original/frozenDocks-32-empty.png) | [Quay, landing and piers](refined/frozenDocks-32-empty.png) · [party](refined/frozenDocks-32.png) | [19](refined/frozenDocks-19.png) changes the usable berths. Track the water all the way to open sea. Keep the cart and crates by loading points. |
| Street | [One-sided plaza](original/snowStreet-32-empty.png) | [Crossing, shop fronts and low foreground walls](refined/snowStreet-32-empty.png) · [party](refined/snowStreet-32.png) | [49](refined/snowStreet-49.png) moves the street junction. Check pavement width, market access and the lane between buildings. |

## Three independent checks

1. **Artwork.** Compare against the tavern at figure scale. Keep the camera and sprite registrations fixed. The 131 earlier environment plates retain their manifest entries. The new [bedrock](../illustrated/bedrock.md) and [edge and sail study](../illustrated/returns.md) supply a continuous rock surface, an ice return and the fallen sail for the shipwreck. Quieter ground patterns share a world origin. All five tavern captures for seeds 7, 19, 32, 49 and 81 matched the approved PNGs byte for byte.
2. **Composition.** Build the shell and approaches first. Establish uses for the spaces, anchor structures, furnish in groups, then vary small details. Review empty and occupied together. Check the same seed across versions before trying additional seeds. Seed 106 uses a 2 × 2 young dragon. The five revised recipes use version 2. Regenerating an old seed uses the current recipe. Keep the saved board to preserve an earlier arrangement.
3. **Play.** Validate the grid before deploying the roster. Test movement, targeting, manual edits and persistence. The diorama traces the actual material cells and draws beyond them with pointer events disabled. A hull split into islands or pierced by an edit falls back to ordinary tile joins. The grid remains authoritative at rounded corners, at the bow and under projecting rock. Use **Tática** for exact cell boundaries.

## Reproduction

In **Gerar encontro tático** select an environment, set **Semente e reprodução**, preview, publish and switch to **Diorama**. For the camp and ship, **Acampamento nevado** and **Barco de pesca** are optional checkboxes. See the [snowy camp](../titio/map-2-4.png) and the [fishing boat](../titio/map-2-3.png) in the winter archive. See the [production guide](../expedition/pipeline.md).

The [browser study](../../../../../tests/e2e/gm-composition.spec.ts) uses 1720 × 1180 and **Ajustar e centralizar mapa**. It strips actors from a copy of the exact board for each empty view. Each version has 60 captures. Preserve the original bank from the pre-revision layouts. The [fixed-size tests](../../../../../tests/gm-composition.test.ts) compare structural cells across seeds independently of the distribution of small props.

```sh
npm test -- gm-composition gm-expedition gm-titio
npx playwright test gm-composition gm-expedition gm-tavern gm-titio --workers=1 --trace off
```
