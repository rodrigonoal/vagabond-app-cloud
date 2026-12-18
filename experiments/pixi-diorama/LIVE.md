
# Live battlefield pilot

The pilot uses the real local GM Desk and its player presentation. Create or import a tavern with the existing encounter generator and choose **Diorama**. The map consumes the actual encounter and publishes the usual public scene. There is no dependency on the static feasibility study’s generated files or on the Three.js server.

## Run locally

Use Node 24, the repository’s installed dependencies, and Playwright Chromium. From the project root:

~~~powershell
npm ci --prefix experiments/pixi-diorama
npm --prefix experiments/pixi-diorama run live:build
npm --prefix experiments/pixi-diorama run live:reference
~~~

Run the previews in separate terminals.

~~~powershell
npm --prefix experiments/pixi-diorama run live:preview
npm --prefix experiments/pixi-diorama run live:reference:preview
~~~

- [Live PixiJS Desk](http://127.0.0.1:5202/mesa-local/gm?battlefield=pixi)
- [Optimized Desk](http://127.0.0.1:5202/mesa-local/gm?battlefield=optimized)
- [Current reference Desk](http://127.0.0.1:5203/mesa-local/gm)

Use **Exibir aos jogadores** to open the corresponding player window. The experimental build remembers the renderer on its own origin and passes the selection to the player window. Use **Diorama** for the square illustrated map. The original build never imports the experimental adapter.

To reproduce the comparisons, keep both previews running and run the review. The harness imports a generated encounter into a disposable browser context and uses the existing controls for edits and playback. It writes the report inputs, screenshots and optional video under `evidence/live/`.

~~~powershell
$env:LIVE_VIDEO = '1'
npm --prefix experiments/pixi-diorama run live:review
~~~

The usual review runs all cases. Set `LIVE_SUITE` to `main`, `interactions`, `dense`, `mobile` or `seeds` to repeat one suite. The measurement suites can be filtered with `LIVE_MODES=current,optimized,pixi`. Run measured suites sequentially so the browser workloads do not compete for the GPU. Use `npm --prefix experiments/pixi-diorama run live:dev` for iterative work.

## Rendering boundary

The pilot makes its integration hooks through a Vite plugin. Hooks are checked at build time because they follow the live application, which is still undergoing unrelated work. These are experimental attachment points and would become explicit typed interfaces in a later production design.

Current scenery, elevation joins, established lighting, participant registration, camera bounds and hit targets remain the source of truth. Both experimental modes cache masonry and foreground joins by the geometry inputs and show a compositor transform during a wheel burst. On release the existing camera commits its target scale and anchor once. The existing pointer and scroll behavior still owns panning, and the player follows the committed GM camera.

PixiJS consumes the native actor and emission canvases as textures, caches them per mounted canvas, and batches changed actor plates and authored combat cels into a shared WebGL target. A GPU material pass treats gelatinous ink. Each finished tile returns to its existing DOM presentation canvas at the same native resolution. This uses the application’s existing depth, prop transparency, contact shadows, focus and input handling. The public window builds its textures only from its own public tokens. Unchanged ordinary actor frames skip upload and submission. A disconnected token is removed from the texture cache. Static scenery edits continue through the existing painter, and the geometry cache invalidates when a relevant fixture changes. Shader or renderer failure uses the existing 2D painter.

The experiment assembles its own local builds and uses the same saves and presentation protocol. Its preview skips service-worker installation so the comparisons start with equivalent caches. The installed offline application, remote multiplayer transport, and physical mobile devices are outside the measured workload.

See [the findings and recommendation](LIVE-RESULTS.md).
