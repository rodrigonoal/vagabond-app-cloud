
# PixiJS feasibility result

**Keep the current renderer for play. PixiJS is the strongest candidate for a small, editable-map pilot.** It matched Three.js B’s zoom in this benchmark and kept the approved illustrations. The next comparison needs to include the cost of updating those layers when the GM edits a live scene.

## Visual evidence

[Ice cave](evidence/iceCave-dusk-comparison.png) · [Furnished tavern](evidence/tavern-dusk-comparison.png) · [Forest trail and river](evidence/crossing-dusk-comparison.png) · [Sailing ship](evidence/sailingShip-dusk-comparison.png) · [Dark tavern](evidence/tavern-dark-comparison.png) · [Dense tavern](evidence/tavern-dusk-dense-comparison.png)

At 54 pixels per cell, PixiJS reproduced the approved baked reference pixel for pixel in all six captures, including the dense and dark taverns. In the independently opened current renderer, the cave differed by 1,174 of 1,296,000 pixels and the forest by 14 pixels. All channel deltas were at most 8, and the other four reproduced exactly. The three views use the same public scene JSON, floor projection and cell scale within 0.56 pixels. The three-up panes center vertically a little differently. At zoom levels far from the bake scale or with a narrow viewport, resampling and the edge of the baked field can become visible.

| Scene | Current and PixiJS at rest | Three.js B |
|---|---|---|
| Ice cave | Reflected light and gradual darkness preserve the cavern silhouette. | Separate props and the rectangular elevation remain visible. |
| Furnished tavern | Side walls, columns, doorway and warm framing carry through. | Framing gaps, simpler joins, and the exposed floor patch remain visible. |
| Forest trail and river | The organic bank, path, ground cover and foreground transparency carry through. | The bank steps, vegetation staging, near-black trees and blockier silhouette remain visible. |
| Sailing ship | Hull volume, full rails, integrated figurehead and atmospheric water carry through. | The deck reads as a platform with a shallower hull and simplified prow. |

[Moving torch and imbued sword](evidence/dark-tavern-torch.webm) · [Fire, lightning, slash and empty-cell area effect](evidence/illustrated-combat.webm) · [Bridge and water mask probe](evidence/depth-and-water.webm)

The moving torch uses a material receiver map and directional blocker field. It switches the floor to a cache with the original held light removed. A relief gradient approximates surface normals, with a water-specific sheen and a soft reduction in light across height changes. These are simple lighting proxies. Individual prop normal maps and continuously regenerated shadows for multiple moving lights remain untested. The sword uses an emission mask traced by the existing compositor. Fire, lightning and slash use authored frames with timed particles. The recorded area effect covered 21 squares, including 18 empty squares.

Moving figures use the projected elevation, depth sorting and sampled foreground transparency. The floor retains the approved vertical faces and edge joins. The forest probe shows the figure on the bridge and clips the visible atlas frame at the waterline. This is a visual probe. Editing terrain and multi-level sightlines remain untested. The sample supports illustrated terrain for the existing flat, raised and water cases. Three.js B still provides more headroom for true 3D occlusion.

The study used a shared sprite atlas, a render group for camera transforms and separate alpha masks for moving figures. A frame is scheduled for an input or active animation. The idle camera does not run a render loop. The optional render texture adds a GPU copy of an already flattened floor. [PixiJS render groups and cache](https://pixijs.com/8.x/guides/components/containers/) · [Textures and atlases](https://pixijs.com/8.x/guides/components/textures) · [Masking](https://pixijs.com/8.x/guides/components/scene-objects)

## Performance

The harness used seed 32, the same projected participants and light placements, identical pan and zoom sequences, and the same adjacent-cell move. Movement updates one token in each case, including the 30-participant scene. Each renderer was run separately with the page HTTP cache disabled. Browser animation frame intervals were measured on desktop Chromium with Intel UHD graphics and a roughly 60 Hz ceiling. The 390 × 844 phone viewport used DPR 2 and 4× CPU throttling on the same laptop. PixiJS caps its internal render resolution at 1.35×, which affects the mobile comparison. The emulation leaves physical GPU speed, memory, thermals and deferred texture pressure unmeasured.

All three renderers received the same scene state. Current and PixiJS have visually equivalent scenery and lighting at rest. The current renderer composites those layers live. PixiJS reads them from cache and re-lights a moving torch with an approximate shader. Three.js B draws a less detailed version of several scenes and uses its own shadows. The numbers compare the presented implementations. Startup excludes offline bake time, and the frame loop excludes cache regeneration, network synchronization and live scene editing.

FPS values are shown as **pan / zoom / token movement**. Desktop means weight each of the four maps equally.

| Workload | Current | Three.js B | PixiJS |
|---|---:|---:|---:|
| **Normal desktop mean** | 56.3 / 35.5 / 57.0 | 54.2 / 60.0 / 60.0 | 60.0 / 60.0 / 53.1 |
| Ice cave | 55.4 / 31.8 / 54.0 | 47.0 / 60.0 / 60.0 | 60.0 / 60.0 / 52.3 |
| Furnished tavern | 56.8 / 37.7 / 60.0 | 60.0 / 60.0 / 60.0 | 60.0 / 60.0 / 53.1 |
| Forest trail and river | 54.7 / 24.9 / 54.0 | 60.0 / 60.0 / 60.0 | 60.0 / 60.0 / 53.1 |
| Sailing ship | 58.4 / 47.7 / 60.0 | 49.7 / 60.0 / 60.0 | 60.0 / 60.0 / 54.0 |
| Dense tavern | 57.6 / 33.8 / 55.9 | 60.0 / 60.0 / 60.0 | 60.0 / 60.0 / 52.3 |
| Mobile emulation, ice cave | 60.0 / 16.0 / 36.4 | 56.8 / 60.0 / 60.0 | 60.0 / 60.0 / 58.9 |

PixiJS matched B’s roughly 60 FPS zoom and reached 1.69× the current renderer’s desktop zoom rate. In mobile emulation it reached 3.76× the current zoom rate and 1.62× its token movement rate. B led desktop token movement. Over the four desktop maps, p95 zoom intervals ranged from 33 to 67 ms in the current renderer and stayed close to 17 ms in PixiJS. PixiJS still had individual slow frames during token movement.

Cold page startup to the study’s ready signal, in milliseconds.

| Workload | Current | Three.js B | PixiJS |
|---|---:|---:|---:|
| Normal desktop mean | 803 | 287 | 339 |
| Dense tavern | 735 | 368 | 276 |
| Mobile emulation, ice cave | 2,760 | 636 | 428 |

Each row uses one run per map and renderer. Full frame-time percentiles and both PixiJS probes are in the raw results.

PixiJS reported zero idle draws during each one-second settled sample. The extra RenderTexture has no demonstrated advantage over drawing the baked floor once. The movement probes with the shader disabled and with the extra cache landed close to the ordinary PixiJS movement result. Those single measurements cannot isolate GPU costs.

The page Resource Timing entries measured about 6.20 MiB of decoded startup JavaScript for the current study, 0.60 MiB for B and 0.45 MiB for PixiJS. PixiJS also reads about 1.6–2.6 MiB of fixture textures and room data, depending on the scene. The cave alone reads about 2.60 MiB, mostly from two full-floor PNGs. The page counters omit worker-loaded images, so the PixiJS texture sizes come from the files. The first combat effect also loads a separate 0.70 MiB JavaScript chunk and 0.22 MiB atlas before compression. The startup times reflect these builds and their different preparation paths. A production adapter would need to budget asset transfer, texture memory and regeneration together. [Raw timing, parity and interaction results](evidence/measurements.json)

## Weighted decision

Scores are reviewer judgments on a 10-point scale. Higher scores for migration complexity mean less work, and the mobile scores reflect emulation. The art scores keep the user’s two prior ratings rounded to whole points. PixiJS earned the same resting art score as the reference, with a deduction for its motion and cache limits. Current leads in integration readiness. PixiJS leads this feasibility comparison because it retained the art while improving camera throughput.

| Criterion | Weight | Current | Three.js B | PixiJS |
|---|---:|---:|---:|---:|
| Artistic identity | 30% | 9 | 6 | 9 |
| Rendering performance | 20% | 7 | 8 | 9 |
| Lighting and VFX potential | 15% | 7 | 9 | 9 |
| Mobile performance | 10% | 5 | 7 | 8 |
| Migration complexity | 10% | 10 | 4 | 6 |
| Maintainability | 10% | 9 | 5 | 6 |
| Elevation capabilities | 5% | 7 | 10 | 7 |
| **Weighted result** | **100%** | **7.90** | **6.85** | **8.20** |

## Migration implications

| Approach | Work required |
|---|---|
| Optimize the current renderer | Start by isolating camera transforms, caching static DOM and SVG composition, and invalidating light regions only when their inputs change. The existing renderer already has the most complete live scene behavior. |
| PixiJS | Extract a reusable cache for floor, props, elevations and author masks from the approved render paths. Add invalidation for each affected layer, then port picking, focus and visual events around the existing gameplay state. Move appearance composition to a cache keyed by portraits and facings. |
| Three.js B | Do the same gameplay adaptation and also rebuild art conventions for visible geometry, joins, hulls, shorelines and atmospheric staging. Reserve it for cases where actual 3D interaction earns that extra art and tooling cost. |

The smallest useful follow-up would compare the current renderer with isolated camera optimizations against PixiJS on one editable battlefield and its player view. Exercise cache updates when a door opens, a token crosses a foreground silhouette, a light moves, a creature changes appearance, or scenery is edited. Use physical iOS and Android devices to check cold load, repeated map switches and texture memory. Keep Three.js B paused as a reference for actual 3D interaction.
