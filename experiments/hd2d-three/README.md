
# Illustrated Diorama Renderer

Candidate B uses Three.js depth and lighting beneath Vagabond's illustrated characters, props and materials. The square grid stays aligned to the screen at 0° yaw. The orthographic floor pitch matches the current renderer's 0.58 projection. Candidate A remains a reference treatment inside the same experiment.

## Open the study

Use Node 24 and the repository's existing dependencies. Install the experiment with `npm ci --prefix experiments/hd2d-three`. Start it with `npm --prefix experiments/hd2d-three run dev -- --port 5186 --strictPort`. It opens at http://127.0.0.1:5186/. **Compare** opens the current renderer and either treatment at the same pixels per cell. The **Interaction course** demonstrates stairs, deep water, the Harpy and the imbued weapon.

The four paired seed 32 captures show the [ice cave](evidence/illustrated/iceCave-dusk-b.png), [furnished tavern](evidence/illustrated/tavern-dusk-b.png), [forest trail and river](evidence/illustrated/crossing-dusk-b.png) and [sailing ship](evidence/illustrated/sailingShip-dusk-b.png). The forest study starts from the generator's Crossing recipe with grass, dirt approaches and approved trees added to the shared fixture. The generator's river and bridge layout remain the same for both views.

| Preset | Ice cave | Furnished tavern |
|---|---|---|
| Full light | [Comparison](evidence/illustrated/iceCave-day-b.png) | [Comparison](evidence/illustrated/tavern-day-b.png) |
| Penumbra | [Comparison](evidence/illustrated/iceCave-dusk-b.png) | [Comparison](evidence/illustrated/tavern-dusk-b.png) |
| Darkness | [Comparison](evidence/illustrated/iceCave-dark-b.png) | [Comparison](evidence/illustrated/tavern-dark-b.png) |

[Candidate A comparison](evidence/illustrated/iceCave-dusk-a.png) · [Dark tavern and fireball](evidence/illustrated/dark-tavern.webm) · [Forest route behind the oak](evidence/illustrated/river-trail.webm) · [Stairs, pit, bridge, Harpy, wading and weapon](evidence/illustrated/stairs-pit-water-weapon.webm) · [Crowded tavern](evidence/illustrated/crowded-encounter.webm)

## What changes in B

- Native, nearest-neighbor character textures preserve authored pigment ramps and equipment. An emission layer carries registered torch and sword pixels. The flame position comes from the compositor's attachment coordinates as the actor turns.
- Full light keeps saturated floor and prop colors. Penumbra cools the fill. Darkness lowers the fill and retains sprite silhouettes while torches, the hearth and selected fixtures light nearby surfaces.
- The cave uses connected illustrated rock around the tactical cells. The tavern extends planks into cutaway walls and continues its approach outside the door. The forest extends both banks and the river past the grid. The ship has a connected deck, rails, textured hull and ocean.
- Square, height-aware picking remains independent of the illustrated apron. Application rules validate the recorded routes during baking. Water obscures submerged pixels while a flying actor stays above the plane.

The benchmark waits for CSS backgrounds, masks, HTML images, SVG images, participant canvases and Three.js textures. Both panes use the same projected tokens, shared source states, grid settings and measured cell scale. Candidate B depicts some parts of the scene differently, especially architectural cuts, water, shadows and decorations at the edge of the tactical board.

## Reproduce the evidence

Regenerate scene and sprite snapshots after changing fixtures or approved artwork. Both tools use the existing generator and compositor.

```powershell
node --import tsx experiments/hd2d-three/bake-scenes.mjs
node experiments/hd2d-three/bake-art.mjs
npm --prefix experiments/hd2d-three run build
```

The sprite bake uses the running development server. To review the built experiment, run `npx vite preview --host 127.0.0.1 --port 5187 --strictPort` from the experiment folder. Then run the capture script from the repository root.

```powershell
$env:STUDY_URL = 'http://127.0.0.1:5187/'
$env:STUDY_RECORD = '1'
node experiments/hd2d-three/review.mjs
```

The experiment uses local assets and has independent entry points, build and package files. The review generates local captures under `evidence/`. See [performance results](PERFORMANCE.md) and [migration readiness](MIGRATION.md).
