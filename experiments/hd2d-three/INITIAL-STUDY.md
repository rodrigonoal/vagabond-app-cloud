
# Initial Three.js feasibility study

This archive describes the prototype before the artistic validation amendment. See the [Illustrated Diorama Renderer study](README.md) for the current interface and evidence.

The Ice Cave benchmark opens on seed 32 from the existing encounter generator. The current player renderer and both Three.js treatments consume the same generated board and projected token data. The benchmark gives Bran a visible torch and lights one existing crystal in all three views. The normal roster has six actors. The dense setting places additional opponents in unoccupied cells on the same board for a total of 29 actors.

## Original local procedure

Use Node 24 and the repository's existing dependencies. Install the experiment's local dependencies with `npm ci --prefix experiments/hd2d-three`. Start the study with `npm --prefix experiments/hd2d-three run dev -- --port 5186 --strictPort`. The app opens at http://127.0.0.1:5186/. Use **Compare** to open the three panes together. The scene selector also opens the Sanctuary Crossing interaction study.

From `experiments/hd2d-three`, run `npm run build` and `npx vite preview --host 127.0.0.1 --port 5187 --strictPort` for the production build of the experiment. From the repository root, capture the evidence with PowerShell.

```powershell
$env:STUDY_URL = 'http://127.0.0.1:5187/'
$env:STUDY_RECORD = '1'
node experiments/hd2d-three/review.mjs
```

The review uses the repository's Playwright Chromium and writes PNGs, WebM recordings and raw measurements to [evidence](evidence/). Use `?dense=1` on either renderer to see the stress variant. The experiment has its own package, lockfile, build and entry points.

[Three-way comparison capture](evidence/comparison.png) · [Movement and water recording](evidence/movement.webm) · [Combat effects recording](evidence/combat.webm) · [Performance results](PERFORMANCE.md)

| Aligned camera | Slight turn | First prototype |
|---|---|---|
| ![Zero yaw](evidence/b.png) | ![Eight degrees yaw](evidence/b-slight.png) | ![Twenty-eight degrees yaw](evidence/b-original.png) |

| Daylight | Penumbra | Darkness |
|---|---|---|
| ![Daylight](evidence/b-day.png) | ![Penumbra](evidence/b.png) | ![Darkness](evidence/b-dark.png) |

## Compare the artwork

| View | What it shows |
|---|---|
| Current | The shipped React, CSS and Canvas player map, mounted with the shared public scene |
| A · Illustrated 2.5D | Approved silhouette plates, painted relief faces, upright pixel art and shallow support geometry |
| B · Hybrid HD-2D | The same illustrated silhouettes and roster, with textured rock depth, material-specific edges and shadows cast by solid forms |
| Sanctuary Crossing | A standalone demonstration of the physical effects that the frozen cave cannot show, including wading, ripples and crossing above water |

The screen-aligned camera has zero yaw and 35.5° pitch. Its projected floor depth is 0.58 times the horizontal cell size, matching the original diorama. At 8° the side faces read more clearly and the grid becomes slightly diagonal. The first prototype uses 28° of yaw and 47.5° pitch, which exposes more top surfaces and makes the scene read closer to an isometric game. Pitch can also be varied independently. Character plates face the camera horizontally and compensate for vertical foreshortening. Their feet stay at the same tactical coordinates.

The cave tarn stays frozen, with the original painted shoreline and solid footing. The sanctuary uses a continuous translucent stream, deeper color in the channel, illustrated reflections and movement ripples. Shadows use simplified volumes and separate contact shading. Bran's light uses the compositor's flame coordinates on the currently facing sprite. The torch and Harpy animate during the sanctuary route. An idle view holds its last frame.

**Play route** demonstrates the stairs, raised platform, passage behind a column, pit, bridge and wading. The Harpy follows a separate airborne path. The path checks use the domain relief and movement functions against the fixture's obstacles. Click a wall-adjacent, elevated or submerged cell to inspect its coordinates. The grid and spell area are separate overlays. Fire and lightning reuse the existing illustrated impact atlas, with short local light pulses and particles. Weapon emission comes from the attached sword pixels.

## Artwork and implementation cost

The hero compositor and character choices transfer directly. So do indexed creatures, transparent monster plates, horizontal facing and tactical footprint data. The cave reuses the shipped snow and rock textures, rock rims, crystal plates, ground details and tarn. Grass, stone, timber, foliage and furnishings transfer to the sanctuary. A painted front view remains useful as a plate. A camera that exposes new faces requires a side texture or modeled support. The study also approximates the current renderer's outer apron and three-dimensional shadow silhouettes.

The experiment needs a terrain adapter, sprite textures with anchors, attachment coordinates and a pixel-art lighting policy. Extending it across the catalog would also require profiling multiple fog and lighting regimes, checking irregular footprints and submerged tokens, testing context loss and browser support, and reviewing the art at ordinary play scale. The fixture and benchmark describe a feasibility study of one approved layout.

## Decision

**GO WITH CONDITIONS.** Candidate B best represents the intended direction when the camera is screen aligned and the art defines most silhouettes. Candidate A shows a useful lower-cost treatment for scenes with little vertical interaction. Keep the existing renderer for play until the hybrid passes a physical mobile run, preserves depth and silhouette on several existing boards, and has a path for loading the scene without duplicating the rule and art bundles.
