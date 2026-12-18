# Native battlefield measurements

Chromium 159.0.8154.6 on ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11). The desktop framebuffer was 1440 × 960 at DPR 1. The phone was a 390 × 844 Chromium emulation at DPR 2 on that same computer. No mobile processor, thermal behavior or physical touch latency was measured.

## Frame cadence

FPS is based on unique document timeline timestamps at which Pixi submitted a draw. Duplicate submissions in a single frame count once. This measures browser frame delivery to the renderer. It cannot certify presentation by the monitor. Bold values fall below the requested numeric targets. Follow combines zoom and centering, so it uses the zoom threshold.

| Viewport and actors | Pan | Zoom | Follow | Move | Combat | Repeated combat |
| --- | --- | --- | --- | --- | --- | --- |
| desktop-6 | **59.6** | **53.3** | 55.7 | 59.1 | 55.3 | 60 |
| desktop-30 | **59.6** | **54.1** | **54.4** | 59.1 | 53.8 | 58.1 |
| desktop-60 | **59.6** | 56.4 | 55.7 | 58.2 | 52.4 | 57.2 |
| phone-6 | 58.3 | 58.7 | 60 | 59.1 | 58.1 | 60 |
| phone-30 | 58.3 | 58.6 | 60 | 59.5 | 57.6 | 60 |
| phone-60 | 58.3 | 49.1 | 47.1 | 59.1 | 57.4 | 57.7 |

### Frame intervals in milliseconds

Each cell lists p50 / p95 / p99. Maximum intervals and individual zoom and combat gaps over 75 ms are retained in [the trace summary](performance.json).

| Viewport and actors | Pan | Zoom | Follow | Move | Combat | Repeated combat |
| --- | --- | --- | --- | --- | --- | --- |
| desktop-6 | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 133.3 | 16.7 / 16.7 / 100 | 16.7 / 16.8 / 33.2 | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 |
| desktop-30 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 100 | 16.7 / 16.8 / 116.7 | 16.7 / 16.8 / 33.3 | 16.7 / 16.8 / 49.9 | 16.7 / 16.8 / 33.4 |
| desktop-60 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 83.3 | 16.7 / 16.8 / 66.7 | 16.7 / 16.8 / 33.4 | 16.7 / 16.8 / 66.7 | 16.7 / 16.8 / 49.9 |
| phone-6 | 16.7 / 16.8 / 33.4 | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 | 16.7 / 16.7 / 33.3 | 16.7 / 16.8 / 16.8 | 16.7 / 16.7 / 16.8 |
| phone-30 | 16.7 / 16.8 / 33.4 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 | 16.7 / 16.7 / 16.8 |
| phone-60 | 16.7 / 16.8 / 33.4 | 16.7 / 33.4 / 33.4 | 16.7 / 33.4 / 33.4 | 16.7 / 16.8 / 33.4 | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 33.3 |

### CPU time in drawing callbacks in milliseconds

Each cell lists p50 / p95 / p99. Instrumentation wraps animation-frame and resize callbacks which changed the draw counter. It excludes React state, projection, asset preparation outside these callbacks, driver execution and waiting for the browser to present. The frame intervals above include those delays when they interrupt draws.

| Viewport and actors | Pan | Zoom | Follow | Move | Combat | Repeated combat |
| --- | --- | --- | --- | --- | --- | --- |
| desktop-6 | 0.2 / 0.4 / 0.4 | 0.3 / 0.6 / 0.8 | 0.4 / 0.6 / 0.7 | 0.7 / 1.2 / 1.7 | 0.3 / 0.6 / 1 | 0.3 / 0.5 / 0.8 |
| desktop-30 | 0.2 / 0.3 / 0.5 | 0.3 / 0.6 / 0.8 | 0.4 / 0.6 / 0.7 | 0.7 / 1 / 1.1 | 0.4 / 0.8 / 1.4 | 0.3 / 0.6 / 0.9 |
| desktop-60 | 0.2 / 0.4 / 0.5 | 0.4 / 0.7 / 0.9 | 0.4 / 0.6 / 0.8 | 0.6 / 1.2 / 1.4 | 0.4 / 0.9 / 1.4 | 0.4 / 0.9 / 1.4 |
| phone-6 | 0.3 / 0.5 / 0.6 | 0.6 / 1 / 1.2 | 0.4 / 0.8 / 0.9 | 0.6 / 0.8 / 1.2 | 0.3 / 0.6 / 0.8 | 0.3 / 0.5 / 0.7 |
| phone-30 | 0.2 / 0.4 / 0.6 | 0.7 / 1 / 1.4 | 0.4 / 0.5 / 0.6 | 0.7 / 1 / 1.2 | 0.4 / 0.9 / 2 | 0.5 / 1 / 1.4 |
| phone-60 | 0.3 / 0.6 / 0.8 | 1.2 / 1.9 / 2.6 | 1 / 1.9 / 2.7 | 0.8 / 1.3 / 1.8 | 0.5 / 1.1 / 1.5 | 0.5 / 1.3 / 2 |

### Earlier camera pass

The [earlier run](before-camera.json) used the same seven-second zoom. It precedes the retained single-device-pixel grid, scroll translation and public caption observer changes. The [first run](first-run.json) used only 2.35 seconds of zoom and retained trace arrays during heap sampling. Its heap figures include test bookkeeping.

| Viewport and actors | Pan | Zoom | Follow | Move | Combat | Repeated combat |
| --- | --- | --- | --- | --- | --- | --- |
| desktop-6 | **59.6** | **51.9** | 59.6 | 59.1 | 55.5 | 60 |
| desktop-30 | **59.6** | **52.1** | **52.2** | 57.8 | 52.2 | 58.6 |
| desktop-60 | **59.6** | **49.3** | **46.6** | 59.1 | 51.5 | 57.6 |
| phone-6 | 58.3 | 58.7 | 60 | 58.7 | 57.9 | 60 |
| phone-30 | 58.3 | 58.3 | 58.7 | 58.7 | 57.6 | 59.6 |
| phone-60 | 58.3 | 44.6 | 36.8 | 57.8 | 56.9 | 59.6 |

## Load, lighting and storage

Timings are milliseconds. Load starts at player navigation with a fresh browser context. Mount begins at the first instrumented callback with the canvas present. Both end at the first ready draw. Decode measures awaited image.decode calls which can overlap. Ambient covers six published transitions, including public scene processing. Motion onset starts at the synthetic sender. The last column counts extra draws across the initial and final idle windows.

| View | Load | Mount | Image decode p95 | Ambient p50 / p95 | Motion onset p50 / max | Idle draws |
| --- | --- | --- | --- | --- | --- | --- |
| desktop-6 | 1297 | 668 | 116.6 | 32.8 / 133.2 | 33.5 / 52.9 | 0 / 0 |
| desktop-30 | 902 | 390 | 49.4 | 31.5 / 105.7 | 33.8 / 48.2 | 0 / 0 |
| desktop-60 | 882 | 379 | 39.3 | 44.8 / 181.8 | 33.7 / 72.9 | 0 / 0 |
| phone-6 | 833 | 331 | 35.6 | 38.5 / 89 | 32.8 / 52.2 | 0 / 0 |
| phone-30 | 865 | 357 | 43.2 | 33.2 / 83.7 | 33.8 / 42 | 0 / 0 |
| phone-60 | 1484 | 676 | 76.8 | 31.8 / 103.8 | 33.3 / 49.2 | 0 / 0 |

Uploads count WebGL texImage2D and texSubImage2D calls, including allocation. GPU figures estimate uncompressed registered RGBA sources and the shared combat atlas. They exclude driver storage, framebuffer surfaces, temporary projectiles and CPU image copies. One color buffer alone costs width × height × 4 bytes. Heap is Chromium used JS heap after forced garbage collection. Growth covers the whole page, including test code. The first burst loads and retains combat resources. Warm growth is the additional change over the next 24 attacks. This run cannot establish a long-term leak rate.

| View | Startup uploads | Camera uploads | Light / move uploads | Combat / repeat uploads | Texture peak MiB | Heap start MiB | Growth MiB | Warm growth MiB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| desktop-6 | 47 | 0 | 16 / 1 | 2 / 0 | 5.53 | 27.73 | 2.44 | 0.12 |
| desktop-30 | 48 | 0 | 16 / 1 | 2 / 0 | 5.54 | 27.99 | 2.77 | 0.17 |
| desktop-60 | 49 | 0 | 16 / 1 | 2 / 0 | 5.54 | 28.34 | 3.28 | 0.16 |
| phone-6 | 47 | 0 | 16 / 1 | 2 / 0 | 5.53 | 27.8 | 2.55 | 0.11 |
| phone-30 | 48 | 0 | 16 / 1 | 2 / 0 | 5.54 | 28.05 | 2.93 | 0.16 |
| phone-60 | 49 | 0 | 16 / 1 | 2 / 0 | 5.54 | 28.42 | 3.33 | 0.17 |

## Separate window latency

Two real local windows with the seven visible actors of tavern 32. Each row gives minimum / median / maximum in milliseconds over 12 keyboard moves split across two torch bearers. Capture starts at keydown or publication and ends after the first native movement draw. The second row inserts a fixed one-way delay before BroadcastChannel delivery. It is synthetic and provides no WAN or remote-device measurement. Local timing variability and warm-up affect both series. [Raw observations](latency.json).

| Added delay | Key to GM | Key to player | Send to player |
| --- | --- | --- | --- |
| 0 | 96 / 134.5 / 168 | 126 / 194.5 / 290 | 49 / 81 / 158 |
| 80 | 91 / 112 / 140 | 181 / 229.5 / 275 | 110 / 132.5 / 155 |

## Reproduction

Use Node 24 and run npm run build:pixi. Serve apps/web/dist with Vite preview on 127.0.0.1 port 5232. Run the scripts from the repository root in order.

~~~sh
node --import tsx scripts/battlefield/performance.ts
node --import tsx scripts/battlefield/latency.ts
node scripts/battlefield/report.mjs
~~~

The isolated test generates the seed 32 tavern through the domain, reserves two legal destinations, repeats a shared bandit appearance for stress, projects visibility, validates the message, then passes only public data to a player window. No GM rendering or encounter generation runs during sampling. The camera test scrolls the viewport and changes the grid scale directly. Follow uses the regular channel patch subscriber. Two simultaneous light bearers traverse reversible one-cell segments in opposite playback passes. The scripted effects address every actor except the caster, with eight initial attacks then 24 more at 440 ms spacing. Idle windows last 1.5 and 1.2 seconds plus a 100 ms settling sample. No screen recording runs during timing. This is a fixed workload on one machine. Real encounters can involve many more distinct textures.
