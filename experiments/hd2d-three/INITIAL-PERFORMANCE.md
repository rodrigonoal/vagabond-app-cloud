# Renderer comparison

Chromium ran the production study build at 1440 × 900 on an i7-11800H laptop. It reported ANGLE, Intel UHD Graphics and Direct3D 11 for WebGL. The phone preset used a 390 × 844 viewport at 2× device pixel ratio with 4× CPU throttling on the same laptop GPU. It does not measure phone thermals or GPU limits.

After the stills warmed the browser, each run measured navigation to the first ready map. The frame samples cover 72 pan frames, 54 zoom frames and 54 movement frames. Movement alternates the same torchbearer between the same two cells in each treatment of a given roster. The camera procedures apply equivalent operations through each renderer's own controls. They do not measure display scanout, network round trips or full application startup.

| Renderer and roster | Actors | Ready, ms | Pan FPS | Zoom FPS | Move FPS | P95 pan / zoom / move, ms | JS heap, MB |
|---|---:|---:|---:|---:|---:|---:|---:|
| current normal | 6 | 1724 | 56.8 | 19.1 | 37.2 | 16.8 / 66.7 / 133.3 | 57.0 |
| a normal | 6 | 1796 | 60.0 | 60.0 | 60.0 | 16.8 / 16.7 / 16.8 | 36.9 |
| b normal | 6 | 1440 | 60.0 | 60.0 | 60.0 | 16.8 / 16.8 / 16.8 | 36.4 |
| current dense | 29 | 1742 | 53.3 | 12.1 | 29.2 | 33.3 / 150.0 / 66.6 | 32.0 |
| a dense | 29 | 1632 | 60.0 | 60.0 | 60.0 | 16.7 / 16.8 / 16.7 | 39.5 |
| b dense | 29 | 1182 | 60.0 | 60.0 | 60.0 | 16.8 / 16.8 / 16.7 | 40.3 |
| current phone emulation | 6 | 5099 | 59.2 | 5.7 | 16.4 | 16.8 / 250.0 / 133.4 | 33.9 |
| b phone emulation | 6 | 6438 | 60.0 | 60.0 | 60.0 | 16.8 / 16.8 / 16.8 | 36.9 |

Three.js submitted zero draws during the measured idle windows. The raw results include idle main-thread time, P50 and P99 frame intervals, draw calls, textures and browser GPU details. JS heap excludes GPU memory. The camera gains are strongest in zoom, where the experimental camera changes its projection without rebuilding the map layout.

The standalone Three.js entry emits 581 kB minified JavaScript, 150 kB with gzip, including Three.js and the experiment's renderer. It also loads about 6.12 MB of shared rule, generator and character art JavaScript in this isolated build. The current-renderer study loads about 6.81 MB in total and the Three.js study about 6.70 MB, both uncompressed. These are isolated pages and use different rendering dependencies. The sheet's existing dependency graph has no imports from the experiment.

The numeric tour check confirmed Bran above +0.8 units on the dais and below −0.6 in the pit, Fia below −0.55 during wading and the Harpy above +1.4 throughout. The browser check also clicked the raised bridge at its projected screen point and selected the correct grid square. Frame times and scene changes can be reproduced with the commands in [README.md](README.md).

[Raw results](evidence/measurements.json)
