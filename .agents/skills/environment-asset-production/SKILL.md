---
name: environment-asset-production
description: Find, illustrate and register reusable environment plates for Vagabond maps, including modular structures and terrain.
---

## Perspective reference

Use the [registered plates and scale measurements](../../../docs/sprite-studies/production/environment/perspective/README.md) to check parallel edges. Compare the full-resolution first two tables with the [packed end views](../../../docs/sprite-studies/production/environment/perspective/index.html). Register measured taper during offline conversion. Validate each candidate beside the dwarf, human and centaur in a copy of the furnished tavern before installing it. Run `node scripts/player-art/environment-perspective.mjs` to check the catalog and edge spans.

# Inventory and conversion

Search packages/domain/src/gm-scenery.ts and apps/web/public/environment/manifest.json first. Check dimensions against the actual PNG. Reuse an existing cart on snow. A snow-covered canopy needs a seasonal plate.

Use imagegen for missing artwork. Reference docs/sprite-studies/production/environment/illustrated/{taproom,crossroads}.png and the C study. Save the original, exact prompt and references there or in the production review. See frostfair.md for isolated, transparent 3 × 3 components and northgrounds.md for opaque wrapping surfaces. Leave clear gutters. Illustrate directional views separately.

Add objects or surfaces to scripts/player-art/environment.mjs. Run `node scripts/player-art/environment.mjs`, inspect test-results-art/candidates/environment at native size, repeat with `--install` then `--check`. The packer crops alpha components, indexes pigments and checks wrap seams. Reject halos, joined cells, clipped feet or palette noise. Register names, source, packed dimensions, width, contact, footprint and variant in gm-scenery.ts. Anchor [0.5,1] means bottom center. Footprints control rules independently of image bounds. Verify a new plate can be found and placed manually.

Run `node scripts/player-art/environment-catalog.mjs dock` to discover reusable parts and `node scripts/player-art/environment-catalog.mjs barrel --json` for anchors and variants. Update the search groups and connections in that script when adding a family. Run it with `--check` to catch missing or mismatched plates. The manual object picker searches both names, IDs and tags. Search terms in the script are cumulative.

The dock master uses bed:'sea' on floes, wharf and skiff. A bed paints an underlying material and sets water in a generated layout. Register a front with layer:'face' and east/west connections. Use layer:'floor' for a horizontal hatch. A tall mast may rise four cells with a single cell of contact. The permanent obstacle is its socket. Inspect rail joins at both the normal pitch and .58. Surface pairs in GmMasonry.tsx are shared by all layouts. Never branch there on a preset name.

In a flooded room, use one continuous water patch under the furnishings. Check the stack in both views. The material sits beneath local beds, floor details, raised markers and the tactical overlay. An iron grate or steps must remain visible after changing the order in which the map was painted. Compare `docs/sprite-studies/production/environment/titio/before-drain.png` with `map-1-9.png`. For neutral slate with pink flecks after conversion, inspect the blue-grey material mapping for lanternhouse and brineworks in the offline packer.

## Inspect joins in context

Compare [separate ice pieces](../../../docs/sprite-studies/production/environment/composition/original/iceCave-32-empty.png) with the [rock cutaway](../../../docs/sprite-studies/production/environment/composition/refined/iceCave-32-empty.png). Check a packed piece in isolation, joined to its neighbors and alongside a miniature. Control ground contrast through the material palette and world-aligned texture scale. Use a dark rock bed under connected ridges. A return needs a directional view if rotating an upright exposes the wrong face.

Study the [old rail](../../../docs/sprite-studies/production/environment/composition/original/sailingShip-32-empty.png) and [continuous hull](../../../docs/sprite-studies/production/environment/composition/refined/sailingShip-32-empty.png). Reuse the illustrated planking, rail and side pieces. Align them on a common contour derived from the editable materials. Keep the overhang pointer-transparent. Above and beyond the playable area, tree crowns and roofs may extend beyond their anchors without consuming extra cells.

## Procedural locations

Check for a missing facing before illustrating. Use a separate plate for a different perspective, mirror equivalent sides, and keep uprights vertical. Record anchors, painted dimensions, contacts, footprints and orientation in the pack. Confirm joined tracks, doorways, landings and storage against live furniture. Ship every required plate in the offline cache.

Follow [the setting reference](../../../docs/sprite-studies/production/environment/laurewind.md). Use Laurewind by explicit selection, preserve generic fantasy, keep canon separate from proposals and leave the Seeker and Servant undefined. Distinguish public Fivefold sites, Sevenfold ruins, industrial hubs, rural buildings and ancient magical remnants.

## Readability and discoveries

Keep actors legible before adding scenery. Use purposeful areas with access, circulation and grouped furnishings. Choose hidden contents by context, reuse the official Vagabond catalog and tables, and identify procedural weights as generator settings. Keep secrets in the GM encounter and explicitly project revealed fields only. Generation must replay deterministically offline. Validate in the running application with both GM and player views.

Before illustrating a container, door or working surface, inspect the existing catalog at play scale. An empty object and one with a hidden cache use the same art, title and footprint. Keep GM pins and interaction hints separate from the packed plates. Confirm the same layout remains readable with the discovery overlay off.

See [the review and implementation notes](../../../docs/sprite-studies/production/environment/discoveries/README.md).

## Monster silhouettes

The [creature profiles](../../../docs/sprite-studies/production/monster-directions/README.md) use the independent monster packer. Keep scenery separate from actor art. An elongated terrestrial, swimming, serpentine or winged body may have a different illustrated silhouette on each axis. Retain the anchors and allow natural overflow above the ground. Keep paths and cover attached to occupied cells.

## Relief and light

Check existing registered floor, edge, step and ramp PNGs in the [paired relief study](../../../docs/sprite-studies/production/environment/relief/index.html) before commissioning new art. Fit all connections to the same grid and compare a decorative step with ledges one and two grid squares high. Preserve the compressed presentation of faces and the ground contact of stairs, ladders and ramps. The local Core Rulebook v3 Alpha 5 gives 5 feet or 2 metres per square on page 13. Keep the artwork static and upright. Preserve the installed cache and verify every URL with the network disabled.

Tie decorative glow to a scenery ID with a real floor contact. Never bake light coverage into the artwork. Register usable equipment through the domain light catalog with its item ID and documented band. Leave unspecified ranges and any dim cells to the GM.

## Approved environment catalog

Use the [consolidation review](../../../docs/sprite-studies/production/environment/consolidation/README.md) and its plate inventory. Keep opaque source pixels through packing. Compare keyed sources with installed plates and inspect disconnected components before editing. Record support, shadow, surface, reflective and emission regions in gm-environment-materials.ts and gm-emission.ts. Test each real light with its peers off.
