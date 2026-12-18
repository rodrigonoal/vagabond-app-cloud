
# PixiJS illustrated diorama study

The [live battlefield pilot](LIVE.md) uses the editable local GM Desk and player window. This page documents the earlier, fixed-fixture feasibility study.

This isolated study uses the current player renderer as the reference for ice cave, furnished tavern, forest trail and river, and sailing ship. The scene inputs come from the seed 32 fixtures used for the earlier Three.js review. The board remains square with the existing 0.58 floor projection. Candidate B is available alongside PixiJS and the current renderer.

## Run locally

Use Node 24, the repository's existing dependencies and installed Playwright Chromium. Build and serve the earlier Three.js study on port 5187 following its [run instructions](../hd2d-three/README.md). Start the PixiJS dev server on port 5198.

```powershell
npm ci --prefix experiments/pixi-diorama
npm --prefix experiments/pixi-diorama run dev
```

With both servers running, bake the artwork, build the test page and run its preview and review. Use separate terminals for the preview and review.

```powershell
node experiments/pixi-diorama/bake.mjs
npm --prefix experiments/pixi-diorama run build
npm --prefix experiments/pixi-diorama run preview
node experiments/pixi-diorama/review.mjs
```

The PixiJS preview opens at http://127.0.0.1:5199/. Choose **Compare** for the three renderers. The review calibrates all three panes to the same grid scale for its comparison captures. Use **Move party**, **Imbue sword**, **Fire**, **Lightning**, **Slash** and **Area fire** for the interactive demos. Choose **Furnished tavern** and then **Dark tavern** in the light menu, or click **Dense tavern** for the 30-participant fixture.

The bake uses local capture of the shipped player map and the existing character compositor. The authored combat atlas is the one present in the workspace at `apps/web/src/assets/combat-vfx.png`. Artifact files under `generated/` and `evidence/` are local outputs. Regenerate them with the commands above.

## What runs on the GPU

- PixiJS caches the full illustrated floor, scenery, apron and their existing ambient shading. It transforms this texture as a single world layer for camera movements.
- Participant textures come from the current renderer's native canvas at the same scale. Their stationary alpha patches preserve the original occlusion and exact contact shading. During movement, Pixi draws independent atlas sprites, updates their depth, and applies a sampled foreground mask. The static terrain cache contains no actor pixels.
- The second floor texture preserves the same static fixtures with the held torch removed. The moving torch lights this floor through a small shader using a material field, a simple receiver height gradient, blocking tiles, and a water sheen. The blade emission uses the existing sword pixels and a separate local light. Fire, lightning and slash use authored frames with independently animated sparks. The area effect uses the domain coverage function, so empty squares receive effects as well.
- The camera, sprites, masks and effects submit frames on demand. A paused scene has no running React map or Pixi ticker. An optional render texture probe tests whether an extra GPU cache helps a layer that already draws as one texture.

## Deliberate limits

This investigates transfer of approved art into cached render layers. The baking path depends on the current renderer. A production adapter would need reusable invalidation and compositing when scenery changes, a new actor enters, a door opens, a map changes size, or the GM changes visibility. The shadow blocker field, depth-derived normal proxy and waterline cut are test implementations. They do not model general per-pixel occluders, height-dependent light transport or individual authored normal maps for every prop. Foreground transparency is inherited at rest and sampled by depth during movement. Changes in tactical visibility still belong to the existing rules and projection.

See [comparison and recommendation](RESULTS.md). The existing application, renderer, game rules, save formats and earlier Three.js experiment are independent of this package.
