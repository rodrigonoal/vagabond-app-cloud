# Native PixiJS battlefield migration

Work only on `migration/pixijs-hd2d`. Based on full-stack 99d5b319 and its illustrated diorama continuation through 00c7d37a. Git deployment for this branch is disabled. No production integration.

Use Node 24 and `npm ci`, then `npm run dev -- --host 127.0.0.1 --port 5221`. Open [/mesa-local/gm?battlefield=pixi](http://127.0.0.1:5221/mesa-local/gm?battlefield=pixi) and select Diorama. Omit the query for legacy. The GM opens the matching player backend. Use `node --import tsx scripts/battlefield/review.ts` for the six legacy fixtures and append `--native` for the migration. Screenshots are evidence only. They are never loaded by the application.

## M1 camera and textures

One lazy WebGL renderer per board, one retained world, no Pixi ticker. The native canvas draws the base material and grid. Scroll and pinch use the existing accessible controls. The view-sized buffer follows the scroll region and Pixi applies the origin and cell scale. Floor depth is 0.58. Coordinate inversion precedes the existing relief and grid picking. The player starts from the public projection. Context restore requests a draw. Unmount releases the scene and its private texture cache. WebGL initialization errors return to the independent legacy view.

The Three study informed the fixed camera and separation of public state. The earlier Pixi pilots informed the retained camera group, nearest sampling and on-demand draws. There is no captured encounter texture or GPU readback to marker canvases.

[Legacy seed 32](legacy/32-player.png) · [Native foundation](native/32-player.png) · [Pan after pinch](native/pan.png) · [390 × 844](native/narrow.png)

Chromium, 1440 × 960. GM board width 628.56 → 722.83 after wheel → 1301.08 after pinch. Zero additional GM draws during one settled second. Hidden archer absent from player markers. Five projection tests through 250%, 79 integration tests and 22 quick tests passed. Narrow player labels crowd the figures and the controls overlap. Physical touch and context recovery still need verification.

## Next

M2 converts the connected structures, rugs and furnishings. The remaining layers still use their original renderers. M3–4 cover actors and travel, M5–7 lighting, materials and combat, M8–11 the environment catalog, M12–13 tactical and application parity. The zoom, lighting, occupancy, offline, multiplayer and performance matrices remain open. No artistic acceptance beyond the base plane yet.
