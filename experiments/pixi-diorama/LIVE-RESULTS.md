
# Live tavern renderer assessment

**STAY. Keep the current renderer and pursue the targeted camera and scenery-cache changes.** Live PixiJS preserved the tavern’s identity and demonstrated the requested material and combat effects. The measured desktop zoom was close to the optimized DOM renderer, and the PixiJS path added texture uploads and copies to the lighting and edit workflow. The extra backend did not earn a renderer migration in this pilot.

## What the pilot exercised

The GM view and the player popup ran the actual local application. The same seed-32 tavern archive was loaded into separate browser contexts. Scenery and characters were composed from the original application assets and live board state. Seeds 7, 19, 49, 81 and 106 exercise different layouts. The dense benchmark uses extra patrols placed by the same domain code.

[Current player view](evidence/live/current-player.png) · [Optimized player view](evidence/live/optimized-player.png) · [PixiJS player view](evidence/live/pixi-player.png) · [PixiJS GM view](evidence/live/pixi-gm.png)

[Seed 7](evidence/live/seed-7.png) · [Seed 19](evidence/live/seed-19.png) · [Seed 49](evidence/live/seed-49.png) · [Seed 81](evidence/live/seed-81.png) · [Seed 106](evidence/live/seed-106.png) · [Emulated phone](evidence/live/mobile-pixi.png)

[Live editing and combat recording](evidence/live/live-tavern-edits.webm) · [Fire in front of affected creatures](evidence/live/pixi-live-fire.png) · [Tactical area](evidence/live/pixi-tactical-guide.png) · [Gelatinous material and local light](evidence/live/pixi-materials-and-light.png) · [Foreground movement](evidence/live/pixi-foreground.png)

At equal presentation scale the three seed-32 renders use identical public marker positions, visible props and structure. The screenshots retain the paneled walls, columns, doorway silhouettes, warm falloff and original contact registration. Across the 1,382,400-pixel player image, neither experimental result differed from the current renderer by 16 or more levels in any RGB channel. This is a resting-scene comparison. During motion the established DOM composition still owns depth, contacts and the foreground cutouts.

The end-to-end walkthrough added and removed a participant, changed a hero’s weapon and armor, added, moved and removed a barrel, and switched the tavern between light levels. The door opened and closed in the player window after the GM’s edit. Bran moved behind a table and the player view applied the table’s foreground aperture. Both torch bearers moved with their existing attached lights and shadows. The walkthrough also exercised a translucent cube, the fire elemental’s surface light, an imbued weapon and a selected creature’s tactical plate. The fire area in the walkthrough covered occupied and empty ground. The player received the same public positions and followed the GM’s committed zoom. The sampled public messages and player scene excluded the hidden archer.

## Performance

All modes used the same application controls, scene data, visible detail and native pixel canvases. Current ran from a separate build without the pilot adapter. The optimized and PixiJS modes shared the same camera and geometry changes. Camera samples measured the GM window. Movement, light and edit latencies extend from the Playwright action to the corresponding public DOM change, and include browser driver and channel overhead. Startup is a fresh-browser local-server measurement. The GM page starts in tactical view, so the report also measures switching to Diorama. Player startup benefits from assets already available to the matching GM session.

The sustained test uses the same dense tavern and two moving torch bearers. Frame-rate samples are browser animation-frame intervals and include any waiting around edits. JavaScript heap and DOM nodes come from Chromium. Texture figures are color-buffer size estimates. They omit driver allocations, temporary targets and decoded art in other layers. Treat single-run latency and FPS as directional. The camera preview measures a compositor update during a wheel burst, with the original layout commit at its end. The phone player view was reloaded with its page cache disabled at 390 × 844 CSS pixels, DPR 2 and a 4× CPU throttle on the desktop GPU. The connected GM Desk stayed at desktop scale.

| Desktop seed 32 | Current | Optimized current | Live PixiJS |
|---|---:|---:|---:|
| GM startup, ms | 1,766 | 1,518 | 1,442 |
| Enter Diorama, ms | 949 | 476 | 643 |
| Player window ready, ms | 1,474 | 1,390 | 1,571 |
| GM zoom FPS / p95 ms | 35.0 / 50 | 37.8 / 50 | 37.5 / 33 |
| GM pan FPS / p95 ms | 60.0 / 17 | 60.0 / 17 | 60.0 / 17 |
| Token move to player, median ms | 327 | 337 | 509 |
| Player FPS during movement window | 13.4 | 12.2 | 7.8 |
| Ambient update to player, median ms | 326 | 289 | 457 |
| Door update to player, median ms | 497 | 491 | 613 |
| Place furniture to player, ms | 347 | 303 | 326 |
| Move furniture to player, ms | 213 | 188 | 251 |
| Combat effect to player, median ms | 116 | 118 | 184 |
| Player FPS during combat windows | 57.5 | 56.9 | 57.5 |
| Reported JS heap, MiB | 54.3 | 55.1 | 61.2 |

| Dense and mobile player view | Current | Optimized current | Live PixiJS |
|---|---:|---:|---:|
| Dense tavern, 30 participants and 40 moves, FPS / p95 ms | 29.1 / 117 | 34.2 / 100 | 11.3 / 250 |
| Dense tavern, total time for 40 moves, s | 13.8 | 13.9 | 18.1 |
| Dense tavern JS heap before / after, MiB | 56.2 / 90.1 | 56.3 / 85.6 | 78.4 / 97.9 |
| Mobile player ready, ms | 4,324 | 4,401 | 4,412 |
| Mobile token move to player, median ms | 1,471 | 1,174 | 1,374 |
| Mobile FPS during movement window | 5.0 | 5.4 | 4.3 |

[Raw timings, frame tails, texture estimates, geometry checks, and fixture results](evidence/live/live-measurements.json)

PixiJS matched the optimized renderer’s desktop zoom throughput, with a shorter p95 interval in that sample. The optimized renderer reached 34.2 FPS in the dense run, compared with 11.3 FPS for PixiJS using the same 40 moves. The normal PixiJS lighting update took 457 ms at the median, compared with 289 ms in the optimized renderer. Combat throughput after delivery was similar, and PixiJS added setup and presentation latency before the effect appeared.

Chromium reported the same JavaScript heap for the two same-origin tabs within each desktop case. The table shows one reported value. PixiJS also held roughly 4.5 MiB of tracked color buffers for the player’s actor textures, combat atlas and shared target after the normal desktop run. The counters showed no PixiJS submissions during the settled idle sample.

## Migration inventory

| Area | Practical work and consequences |
|---|---|
| Keep | Encounter generator, map geometry and movement rules, authored scenery, sprite and equipment composers, editing controls, saves, command history, visibility, public scene projection and transport. Accessibility and keyboard interactions still belong to the existing Desk controls. |
| Adapt if GPU adoption resumes | Add typed events for completed sprite composition and authored effect frames. Build a scene-to-renderer adapter and a world camera for both views. Pass depth, animated occlusion, relief, terrain-layer IDs, emissive masks and invalidation state as explicit inputs. Preserve testing of private content before any texture creation. |
| Retire after parity | The current canvas cel stamper and per-effect CPU painter could be removed from a verified GPU path. Actor display canvases, depth CSS and scenery composition remain necessary in this pilot. Retiring those requires a separate renderer that preserves prop silhouettes, foreground apertures, wall joins, terrain relief, labels and hit areas. |
| Complexity added | Texture lifetime and eviction, color and premultiplied-alpha parity, renderer fallback, frame batching, lifecycle and context restoration. The shared target in this pilot copies each finished tile back to its DOM slot. A direct world renderer could remove those copies but would take on the composition and depth responsibilities that produced parity here. |
| Estimated effort | A production-quality camera and targeted invalidation pass is roughly **1–2 engineering weeks**. An explicit, reversible GPU effects integration with mobile and offline QA is roughly **2–4 weeks**. Incremental adoption for the full interactive battlefield is roughly **8–14 weeks** after the scene contract and art acceptance are agreed. These are engineering estimates for one developer familiar with the codebase and exclude new art. |
| Remaining risks | Low-memory mobile GPUs can evict textures or lose the context. Installed offline use needs precache coverage for the renderer modules and plates, cache sizing and a fallback. Only local GM/player presentation was measured. Remote latency and reconnect behavior need testing with actual accounts before this approach can be used there. |

The pilot isolated the effect-stamping and material pass cleanly enough to test. It also exposed the cost of retaining two drawing systems to preserve the established artwork. A full GPU world needs a maintainable way to represent the existing layering and interactivity in one scene. The visual results here do not establish that it would reduce the codebase’s rendering complexity.
