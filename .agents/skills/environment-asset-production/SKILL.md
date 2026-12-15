---
name: environment-asset-production
description: Find, illustrate and register reusable environment plates for Vagabond maps, including modular structures and terrain.
---

# Inventory and conversion

Search packages/domain/src/gm-scenery.ts and apps/web/public/environment/manifest.json first. Check dimensions against the actual PNG. Reuse an existing cart on snow. A snow-covered canopy needs a seasonal plate.

Use imagegen for missing artwork. Reference docs/sprite-studies/production/environment/illustrated/{taproom,crossroads}.png and the C study. Save the original, exact prompt and references there or in the production review. See frostfair.md for isolated, transparent 3 × 3 components and northgrounds.md for opaque wrapping surfaces. Leave clear gutters. Illustrate directional views separately.

Add objects or surfaces to scripts/player-art/environment.mjs. Run `node scripts/player-art/environment.mjs`, inspect test-results-art/candidates/environment at native size, repeat with `--install` then `--check`. The packer crops alpha components, indexes pigments and checks wrap seams. Reject halos, joined cells, clipped feet or palette noise. Register names, source, packed dimensions, width, contact, footprint and variant in gm-scenery.ts. Anchor [0.5,1] means bottom center. Footprints control rules independently of image bounds. Verify a new plate can be found and placed manually.

Run `node scripts/player-art/environment-catalog.mjs dock` to discover reusable parts and `node scripts/player-art/environment-catalog.mjs barrel --json` for anchors and variants. Update the search groups and connections in that script when adding a family. Run it with `--check` to catch missing or mismatched plates. The manual object picker searches both names, IDs and tags. Search terms in the script are cumulative.

The dock master uses bed:'sea' on floes, wharf and skiff. A bed paints an underlying material and sets water in a generated layout. Register a front with layer:'face' and east/west connections. Use layer:'floor' for a horizontal hatch. A tall mast may rise four cells with a single cell of contact. The permanent obstacle is its socket. Inspect rail joins at both the normal pitch and .58. Surface pairs in GmMasonry.tsx are shared by all layouts. Never branch there on a preset name.

In a flooded room, use one continuous water patch under the furnishings. Check the stack in both views. The material sits beneath local beds, floor details, raised markers and the tactical overlay. An iron grate or steps must remain visible after changing the order in which the map was painted. Compare `docs/sprite-studies/production/environment/titio/before-drain.png` with `map-1-9.png`. For neutral slate with pink flecks after conversion, inspect the blue-grey material mapping for lanternhouse and brineworks in the offline packer.
