---
name: environment-preset-generation
description: Implement seeded, editable environmental presets in the existing Gerar encontro tático generator.
---

# Add a recipe

Start in packages/domain/src/gm-environment-recipes.ts. Copy the snowStreet entry, choose a stable key, bilingual name, version, habitat, size bounds, material and weighted objects. Plan negative space and approaches first. Keep geometry and detail randomness separate. Use the shared builder for ordinary editable objects and ground tokens. For example, place façades on each side of the street opening, reserve a through lane, then dress the curb.

Trace gm-encounter-layout.ts → gm-tactical-draft.ts → apps/web/src/sheet/GmEncounterGenerator.tsx. Use the existing TL selection, regeneration, backup validation and placement judge. Never store a render-only collision map. Check `npm run typecheck` and `npm test -- gm-expedition gm-tactical-draft`. Pass when a replay is identical, the material survives saving and every actor has a legal deployment and move. Preserve the tavern.

Use `node scripts/player-art/environment-catalog.mjs cargo` before inventing IDs. Register only the recipe in gm-environment-recipes.ts. recipeIds feeds server validation and both UI languages. The plan exposes shape() for layout, detail() for dressing and pick({crate:1,barrel:2}) for weighted variants. place(id,x,y,role,mirrored,size) returns false on overlap. Use 'free' for floor dressing, 'solid' for obstacles and 'difficult' for rough ground. Call region(mask,'sea','water',edge) last to merge water cells and place front edges. Test dry connectivity separately since water has a movement cost and may be traversed. Set water:true on maps with swimmable deployment. Check the printed grid and occupied cells on a 2 × 2 deployment.

For a small preset you can omit compose entirely. Use fixtures like the iceCave entry. Each anchor counts from zero, with negatives counted from the far edge. The rate in chance is from zero to one. Required IDs must always fit. For example, an editable supply cache can use the following array.

```ts
fixtures: [
  {asset:'crate',at:[2,1]},
  {asset:{sacks:2,barrel:1},at:[3,1]},
  {asset:'cart',at:[-4,-2],chance:.6,mirrored:true},
]
```

These rules run after compose, in order. Fit the full mechanical rectangle, including the last row, and reserve enough space around each solid for larger actors. In the first ship draft a stack of cargo sealed the final two squares on a tapered bow. Put bulky cargo at least one rank inboard and test the far edge. A water mask can never repair a solid already placed outside the hull.

For a stepped inlet see `inlet` in the same registry. Reserve the channel as a single mask, add floor accents with a water bed, then run `region`. Absorb short remainders into the last section of a cliff so that a dry cell cannot be trapped behind the next row. Test the narrowest board. In a swim-only encounter, a large body needs a continuous corridor at least as wide as its base. For a curated swimmer that cannot walk, set its marker's walk speed explicitly to zero and choose swim. Check reachable origins across tile seams with the actual footprint.

Use `tests/fixtures/gm-titio.ts` as a worked example of authored deployments, alternate room states and seasonal variations. Reuse an existing recipe when its geometry already fits. Keep the two states separate in the backup and document which combat changes must be carried over by the GM. A replacement plate keeps its original token footprint, so compare both the visible and tactical widths.

## Composition contract

Use the eight stages in the builder agent. First derive a seeded shell. Connect entries and reserve circulation, then allocate activity areas, place structural pieces, furnish those areas and vary details. Check the completed geometry before deploying anyone. Use shape for chamber width, street alignment, beam, tent pitches and pier length. Use detail for choices within those areas. Exercise several seeds at fixed dimensions and compare the underlying cells occupied by structures.

Compare the [closed dock basins](../../../docs/sprite-studies/production/environment/composition/original/frozenDocks-32-empty.png) to the [open waterfront](../../../docs/sprite-studies/production/environment/composition/refined/frozenDocks-32-empty.png). A wharf needs dry access from the quay and an uninterrupted connection to sea. Put cargo at the loading point. The examples in gm-landscapes.ts use ordinary markers. GmLandscape.tsx traces the current material cells and re-evaluates joins after edits. Keep the rules on the unmodified grid. Expose a seasonal variation through the existing recipe when its purpose is unchanged.

## Furnishing work areas

Use the [working rooms study](../../../docs/sprite-studies/production/environment/furnishing/README.md) for examples. Put tools next to their work surface, supplies near storage and a short return at the edge of a busy station. Check the opening behind a screen or counter with a flood fill. Use puddle and slush for shallow difficult ground. Preserve water for actual swimming. Check the default terrain in the manual catalog as well as saved generated boards.
