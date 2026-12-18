# Native battlefield maintenance

The [migration log](README.md) contains the visual comparisons and launch instructions. The production integration decision is separate. All source paths below are relative to apps/web/src.

## Ownership

| Existing system | Native boundary |
| --- | --- |
| Encounter recipes, actor customization, persistence, initiative, movement, attack resolution and player rolls | Continue to use the domain and existing controllers. No renderer state is saved in an encounter. |
| sheet/GmMap.tsx | Owns input, projection mode, tools and the inspector. Converts the current local view and tactical previews to a BattlefieldScene. |
| sheet/GmPresentation.tsx | Applies public revisions, requests a fresh frame after gaps and derives the player scene exclusively from authorized data. Accessible marker captions and bars remain in React. |
| ruinous-league/LeagueMap.tsx | Uses the same map with preview controls. League prepares the encounter, lamps, merchant portraits and fog before rendering. |
| battlefield/Battlefield.tsx | Selects the backend, loads the native module on demand and handles fallback. One canvas per mounted world. |
| battlefield/world.ts | Owns scroll registration, camera geometry, frame scheduling, context restoration, layer reconciliation and teardown. |
| battlefield/scene.ts | Describes view data with domain types and the return types of shared layout and light calculations. No Pixi types or GM storage access. This is a local structure with maps and functions, unsuitable for sending across the network. |

The render path still uses the existing DOM scroll region, keyboard targets and accessible inspectors. The viewport determines the framebuffer size. Pixi transforms a retained root in cell units. Input uses the inverse transform, then the domain grid and relief picking logic. A world-space vertical coordinate includes floor pitch exactly once. Character artwork keeps its original proportions. The fallback can still render the square board independently. Hex and the separate flat tactical mode continue to need the original drawing components.

## Dependency and resource lifetimes

| Change | Work |
| --- | --- |
| Pan, zoom, resize | Reposition and scale the Pixi root. Keep illustrations, composed actor textures and light film. Adapt grid stroke and tactical outlines where necessary. |
| Hover, tool, range, temporary area | Redraw guide geometry on changed input. A placement ghost can request a single catalog image. Public visibility follows the published preview. |
| Move | Use a validated travel record and its existing animation clock. Apply offsets to the actor, equipment masks, contact, shadow and immersion. Rebuild relevant light and foreground masks at reconciliation. No travel record means immediate relocation. |
| Appearance, damage, facing or remains | Reuse the appearance key where possible. Health is excluded from texture identity. An increase in disclosed health can launch the recovery accent. |
| Door or furniture | Recalculate shared layout, aperture, illumination and shadow inputs. Retain each matching plate and update bindings that changed. |
| Ground or layout edit | The material key can change. Complex contours are regenerated together. Cutaway chunks, structures, details and movable sprites remain independently keyed. |
| Combat | Cached atlas frames and reusable sprites are scheduled for finite lifetimes. Emission affects visual shading only. The view consumes resolved outcomes. |
| Close or switch | Detach listeners and observation, cancel the pending frame, destroy texture views, meshes, timers owned by the renderer and renderer resources. |

The scene adapter still enumerates placement descriptors when shared inputs change. Broad changes can rerun React layout and object selection. Incrementality is at the retained sprite, texture and field level. A plate key identifies one placed instance. Its art key must include every input that changes source pixels. Position and tint can vary independently. The registry is private to the world, has a small revision grace period and drops stale texture sources. A revision check prevents late decodes from committing superseded layouts. Only trusted bundled terrain sources use the module-wide embedded image cache.

## Extending the renderer

1. Start with the shared domain recipe, illustrated catalog and placement data. Keep door, reach, projection, damage and movement rules there.
2. Use landscape.tsx and terrain.ts for terrain materials and relief. Use scenery.ts and runs.ts for wall courses, furniture, spans and contiguous objects. Prefer an existing mechanism over branching on a preset ID.
3. For creatures, reuse the existing compositor and fit definitions. Use the approved material inventory and selective pigment masks. An accent need not emit gameplay light. New public data requires an explicit domain projection and disclosure tests.
4. For actor effects, reuse the coordinate registration, casting attachments and atlas. Never derive a player effect by reading the GM window. Temporary travel and impact events stay separate from the persisted encounter.
5. Check the real public scene, an edited seed, a reload and the offline build. Compare matched frames and remeasure on a crowded board. The scripts in scripts/battlefield produce evidence and do not ship as scene sources.

## Future integration risks

The largest remaining maintenance costs are two independently selectable backends, DOM caption layout, temporary animation clock coordination, and the serialized SVG terrain dependency. Shared geometry, illustration, compositor, lighting and timing helpers remain useful whichever view calls them. Retiring legacy square-only presentation layers would require explicit integration approval plus replacement coverage for fallback. Retain flat and hex components while those modes use them.

GPU source estimates do not cover the full memory pressure of decoded textures, shader caches or multiple windows. An offline update also has to fit both the old and new service worker caches during installation. A physical phone should be tested for context pressure when switching tabs, sustained touch navigation, thermal throttling and storage limits. The existing BroadcastChannel presentation requires same-origin browser contexts. Any future remote transport must preserve public projection, revision recovery and ownership of rolls before sending updates.
