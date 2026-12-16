---
name: diorama-art-direction
description: Match new GM Desk scenery to the approved Vagabond tavern when planning or visually reviewing dioramas.
---

## Perspective reference

Use the [top row tables](../../../docs/sprite-studies/production/environment/perspective/../illustrated/orthographic.png) and the [tavern scale study](../../../docs/sprite-studies/production/environment/perspective/scale-after.jpg). Compare [the four chair views and both furniture axes](../../../docs/sprite-studies/production/environment/perspective/index.html) at equal scale. Far edges keep their full width. Apply 0.58 to floor depth once and preserve upright heights, bottom anchors, outline weight and the dimensions of each mattress and tabletop.

# Inspect before illustrating

Read docs/sprite-studies/production/workflow.md and environment/README.md beside it. Under that production directory compare environment/refinement/seed-32.png and angled.png, source/goblin.png, illustrated/dwarf-clans.png, illustrated/orc-clan.png and review/travelers/travelers.png against ../v2/assets/C-art.png. Use the character agent for player reviews.

Use the 0.58 orthographic floor in apps/web/src/sheet/GmMap.tsx. Keep uprights uncompressed with the soles over the anchor. Work in cell widths. A barrel reads at 0.63 cells and a doorway should admit a standing human. Place tall façades on the far edge and cut down foreground walls. Give the party a continuous quiet floor through the focal point. Match the taproom master’s broad navy ink, three value clusters, warm upper-left highlights and violet contact shade. Reserve strong accents for lanterns and landmarks.

Run the gm-diorama Playwright study and compare the same viewport and zoom. Pass when the silhouette, entrances and feet remain readable with a selected actor both in front and behind a prop. Reject stretched front views, clipped ridges and distracting repeats.

The first snowStreet test showed that even small, high-contrast cobbles distract from actors. Reduce material contrast in the offline surface conversion where needed. Check packed plates on the map before changing character sizes. Review the initial deployment with no selection so focus fading cannot hide a bad placement.

## Design the place before placing the party

Read the empty [old clearing](../../../docs/sprite-studies/production/environment/composition/original/woodlandCamp-32-empty.png) and the [camp by the trail](../../../docs/sprite-studies/production/environment/composition/refined/woodlandCamp-32-empty.png). The old tents have no common destination. Start with a clearing and its approaches, then gather tents and seats around the fire. Use shared crowns and irregular group sizes. Vary the route on a second seed. Look for purposeful asymmetry, clear entries, quiet floors and a scale consistent with one standing figure.

In the [old street](../../../docs/sprite-studies/production/environment/composition/original/snowStreet-32.png), one row of façades leaves a plaza. The [crossing](../../../docs/sprite-studies/production/environment/composition/refined/snowStreet-32.png) uses returning blocks, a separate pavement, trade near shop doors and low foreground walls. Trace where a pedestrian would go before approving the layout. Clusters of activity can occupy the center while leaving usable routes around them.

## Procedural locations

Check entrance silhouettes from all four approaches and the cutaway at the foreground. Match furniture to neighbours and doors to complete wall openings. Derive groups and material changes from use. Reject repeated empty rectangles. Compare the structure and population across at least ten paired seeds at different sizes.

Follow [the setting reference](../../../docs/sprite-studies/production/environment/laurewind.md). Use Laurewind by explicit selection, preserve generic fantasy, keep canon separate from proposals and leave the Seeker and Servant undefined. Distinguish public Fivefold sites, Sevenfold ruins, industrial hubs, rural buildings and ancient magical remnants.

## Readability and discoveries

Keep actors legible before adding scenery. Use purposeful areas with access, circulation and grouped furnishings. Choose hidden contents by context, reuse the official Vagabond catalog and tables, and identify procedural weights as generator settings. Keep secrets in the GM encounter and explicitly project revealed fields only. Generation must replay deterministically offline. Validate in the running application with both GM and player views.

Compare light and dark figures on snow, stone, grass, shallow water and wood at default zoom, then with tactical guides. Check label clearance, contact shadows, upright proportions, door and container silhouettes and occlusion by nearer props. Preserve the existing sprite pixels, colors and registration. Adjust the material midtones and prop contrast locally. Compare the same seed before and after.

See [the review and implementation notes](../../../docs/sprite-studies/production/environment/discoveries/README.md).

## Monster silhouettes

Use the [monster registration guide](../../../docs/sprite-studies/production/monster-directions/README.md) when framing beasts. Allow space over tall supports and around swept tails. Check the seated shadow of a mount, the waterline of an aquatic body and the claws of each quadrupedal dragon. Test a winged wyvern and a four-legged dragon separately. Never shrink an elongated animal to make room for a prop.

## Relief and light

Compare the tavern, cavern and forest at fixed gameplay scale before extending the visual treatment. Review textured vertical faces, continuous tops, accessible rims and stairs, aligned contact shadows and vegetation against the [paired relief study](../../../docs/sprite-studies/production/environment/relief/index.html). Check both the crest and the row immediately behind it. Leave labels, bases, movement guides and hit targets readable with the effects off, soft and atmospheric.

Show the origin of every pool of light. Shade occluded floor behind real walls and ledges. Keep unlit crystals and painted flames legible without a surrounding glow in total darkness. Use only a subtle grade for full daylight. Check warm and cold scenes with both light and dark actors.

Keep the exact cell boundaries in the GM guide. Soften the visible light on the floor without filtering the sprites or grid. Check the [doorway comparison](../../../docs/sprite-studies/production/environment/relief/index.html#shadows) and look for the lower edge and contact shadow on raised terrain. Upright figures, furniture and pillars can cast a short fading shadow away from the strongest nearby light.

## Approved environment catalog

Use the [consolidation review](../../../docs/sprite-studies/production/environment/consolidation/README.md) and its plate inventory. Match the tavern reference, native orthographic axes and floor contact. Preserve the approved furniture scale, ink and palette. Differentiate a luminous region from a reflection. Keep flames legible in total darkness.
