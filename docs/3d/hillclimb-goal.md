# Hillclimb Goal • Vagabond 3D HD-2D Engine (`branch: 3d`)

## Objective

Rebuild the entire visual presentation of Vagabond Codex's GM Desk and Player Presentation using **Three.js** for true **HD-2D** rendering — without creating, drawing, or generating any new art assets. Every existing PNG tile, prop, wall, Marionette rig, and monster plate is reused at crisp pixel-art fidelity inside a real 3D lighting, shadow, elevation, and atmospheric particle engine.

> Target impression: an ultra-tuned, living HD-2D tabletop diorama (*Octopath Traveler* / *Triangle Strategy* feel) that stays 100% tactically readable, accessible, and synchronized between GM and Player windows.

## Hard Constraints

1. **Zero new assets:** Reuse existing `/environment/*.png`, `/miniatures/*.webp`, Marionette rigs, and procedural GPU shaders/particles only.
2. **Exact DOM & tactical alignment:** Use an orthographic camera tilted to match the diorama pitch (`0.58`) so every grid square, raised platform, drag handle, spell area, and click target aligns pixel-for-pixel with the accessible DOM layer.
3. **Pixel-art integrity:** `NearestFilter`, no mipmap blur on sprites, `alphaTest` shadow cutouts so shadows match true silhouettes (never opaque rectangles).
4. **No GM UI overlap:** Unify weather, sky mood, particles, and cues under **Atmosfera** (`GmAtmosphere`), and scope map controls strictly to **Luz e Relevo** (`GmGroundControls`), removing duplicate `fog`/`snow`/`rain` toggles.
5. **No gameplay or privacy regressions:** Keep local saves, undo/redo, GM/Player separation, secret exclusion, aiming, dragging, zoom, and pan intact.

## Visual & Technical Pillars

1. **True 3D Relief & Architecture**
   - Extruded 3D prisms for raised stages, ledges, steps, and pits with textured side/front faces.
   - 3D textured walls, doors, arches, pillars, and furniture receiving and casting real shadow maps.
   - Animated 3D water surface with waves, light reflections, and shoreline foam.
2. **GPU HD-2D Lighting & Dynamic Shadows**
   - Time-of-day hemisphere + directional shadow-casting key light. Current budget: `PCFShadowMap` at 1024x1024 for the key and 256x256 per face for up to two point sources.
   - Real 3D `PointLight` emitters for hearths, torches, lanterns, windows, crystals, and tabletop candles with organic flame flicker and dynamic shadow casting for primary sources.
   - Soft additive volumetric light halos and god-ray shafts at windows and hearths.
   - `ACESFilmicToneMapping` tuned to preserve skin tones, wood grain, and pixel-art contrast.
3. **3D Characters & Marionettes**
   - Full reuse of Marionette poses, idle breathing, walking, gestures, mounts, and grapple attachments as alpha-tested 3D cards with true silhouette shadows and grounded contact discs.
4. **Living 3D Atmosphere & Particles**
   - True 3D `THREE.Points` systems for rain, storm, snow, sugarfall, tavern embers/dust, forest leaves/fireflies, cavern spores, ash, mist, and sea spray.
   - Roof shelter awareness, wind vectors, wet ground sheen, and 3D scene cues (`bell`, `tremor`, `debris`, `surge`, `extinguish`, `portal`, `butterflies`, `embers`, `shockwave`).
5. **3D Tactical Overlays & Combat Impacts**
   - Crisp grid lines, movement reach, spell areas, private aim preview, and transient 3D spell/combat light flashes.

## Hillclimb Rubric (100 pts)

| Criterion | Points |
|---|---:|
| True 3D depth, relief, architecture & zero-clipping alignment | 20 |
| HD-2D lighting, dynamic silhouette shadows & material response | 25 |
| Atmosphere, 3D particles, water & living world detail | 20 |
| Pixel-art crispness & character/Marionette integration | 15 |
| Tactical readability, GM/Player sync & zero UI overlap | 10 |
| Smooth 60 FPS frame pacing & responsive zoom/drag | 10 |

## Iteration Plan

- **Round 1:** Remove GM Ambiente/Atmosfera overlap; ship complete `World3D` core (orthographic HD-2D camera, 3D floor/relief/water, 3D walls/props/actors, GPU lights/shadows, 3D particles, tactical overlays, combat flashes) live on `http://127.0.0.1:4384/mesa-local/gm`.
- **Round 2:** Visual inspection via real screenshots across Tavern (dim/dark), Village (lit/rain), Archive, and Snowy Quay; tune shadow bias, exposure, rim/fill balance, water shader, volumetric shafts, and particle density.
- **Round 3:** Polish dynamic torch shadows, foreground prop fading, GM/Player window parity, and performance profiling.

## Evidence on branch 3d

The default GM and player routes use one Three.js WebGL canvas per window. `?battlefield=pixi` and `?battlefield=legacy` select comparison renderers. Three.js renders terrain and upright textured cards, not remodeled furniture or characters. The existing pose system, Pixi Canvas2D tactical ink and worker-calculated visibility film are reused. Window shafts are occluded floor projections, not a volumetric simulation. The visual lights are budgeted separately from the rules for sight and targeting.

### Visual review

- Generated tavern, seed 32, dim and dark: `fixture(32)` with Bran, Fia, Nim and five opponents. Compared the dim view against Pixi at 798x594. The doors, raised stage and character anchors match; the Three.js version has stronger contrast around the hearth and torches. The dark version loses some wood detail at the edges. GM IDs 30-37, public IDs 30-35 and 37; the private archer (36) was absent in the actual player window.
- Village in rain, frozen docks and university: seed 32, representative party plus one bandit. Inspected lamp placement, water, deck textures and indoor contrast. The rain highlights were too uniform, so the shader now weights them by local light and excludes sheltered cells. The university is a separate study; no Archive preset was identified.
- Archived 14x11 tavern: six actors at 1440 and 390 CSS pixels, DPR 2. Playwright checks viewport alignment, screenshot color diversity and changes between frames. The narrow portrait layout fits the board with space above and below. A tool resize previously distorted the Aura and retained stale aim pixels; recreating the texture storage fixed both checks.
- Local review captures (temporary, not game assets): `/tmp/vag-proof-{pixi,dim,dark,player,university}.png`, `/tmp/vag-3d-rain.png` and `/tmp/vag-3d-shore.png`. Regenerate the viewport studies with `npm run test:e2e -- tests/e2e/gm-diorama.spec.ts -g 'Three.js camera' --workers=1`.

### Production replay

One 30-second `live-storm` run per renderer, with both windows, interaction, pointer and retained-memory sampling. Run `INTERACT=1 POINTER=1 RETAINED=1 REPLAY=live-storm RUNS=1 SECONDS_PER_RUN=30 URL=http://127.0.0.1:5244 REPORT=/tmp/vag-3d-storm-final.json node --import tsx scripts/battlefield/performance.ts` against a fresh build served on port 5244. The Pixi baseline is `7acdb8a6` on develop. Both runs built nine light films in the editor.

| Metric | Pixi | Three.js |
|---|---:|---:|
| GM / player FPS | 58.9 / 58.9 | 58.9 / 59.1 |
| GM / player maximum frame interval (ms) | 50.0 / 50.0 | 50.0 / 33.4 |
| Drag input to submission p95 (ms) | 15.1 | 15.1 |
| Aim input to submission p95 (ms) | 24.3 | 26.3 |
| Pan input to submission p95 (ms) | 15.8 | 16.2 |
| Wheel input to submission p95 (ms) | 60.1 | 52.2 |
| Wheel submission p95 (ms) | 11.2 | 13.9 |
| GM hover p95 (ms) | 28.5 | 29.9 |
| Command to public DOM p50 / p95 (ms) | 72.5 / 96.18 | 95.2 / 103.46 |

The run does not establish a performance win or a locked 60 FPS. Next checks: repeat public latency measurements, compare GPU shadows against wall and beam boundaries at every light budget, and review the darkest corners at gameplay zoom. No rubric score assigned.

### Three.js optimization with Gemini 4 Neon

Compared the preceding Three.js run with the median of three optimized production runs (`RUNS=3`, `REPORT=/tmp/vag-3d-neon-final.json`, otherwise the same command). Each replay had 374 synthetic casts in 30 seconds and zero unrendered pointers. Values in pairs are GM / player. Draw counts cover `drawArrays` and `drawElements`, not all GPU work.

| Metric | Before | Optimized |
|---|---:|---:|
| Counted draw calls | 2,034,518 / 2,032,038 | 1,159,273 / 1,079,079 |
| Texture uploads | 2,583 / 2,140 | 1,860 / 638 |
| CPU submission p50 (ms) | 3.1 / 3.3 | 2.0 / 1.9 |
| CPU submission p95 (ms) | 4.8 / 3.9 | 5.0 / 3.7 |
| FPS | 58.9 / 59.1 | 58.7 / 58.9 |
| Pointer to submission p95 (ms) | 26.6 / 26.7 | 25.5 / 28.0 |
| GM wheel input to submission p95 (ms) | 52.2 | 59.6 |
| Command to public DOM p50 / p95 (ms) | 95.2 / 103.46 | 91.46 / 109.03 |

Shadow maps now follow changes in casters and lamp positions. Static cards reuse their transforms. Effects and wakes use dynamic GPU batches instead of repainting the viewport-sized tactical texture. Particle uploads use only the active range. No reduction in shadow resolution, particle budgets or camera resolution. The improvement is lower typical CPU and submission work, not higher FPS. Worst observed intervals reached 66.7 ms and public synchronization p95 ranged from 105.03 to 122.49 ms. The baseline has only one sample per metric.

Build, typecheck, integration (82) and quick checks (25) passed. Of 40 affected browser tests, 37 passed together; the three failures passed twice each after fixing a fractional-pixel screenshot boundary and allowing more time for two-window lighthouse tests. Spell playback still checks the original timings after startup. The test timeouts are not evidence of a faster cold start.
