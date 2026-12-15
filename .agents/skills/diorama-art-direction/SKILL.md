---
name: diorama-art-direction
description: Match new GM Desk scenery to the approved Vagabond tavern when planning or visually reviewing dioramas.
---

# Inspect before illustrating

Read docs/sprite-studies/production/workflow.md and environment/README.md beside it. Under that production directory compare environment/refinement/seed-32.png and angled.png, source/goblin.png, illustrated/dwarf-clans.png, illustrated/orc-clan.png and review/travelers/travelers.png against ../v2/assets/C-art.png. Use the character agent for player reviews.

Use the 0.58 orthographic floor in apps/web/src/sheet/GmMap.tsx. Keep uprights uncompressed with the soles over the anchor. Work in cell widths. A barrel reads at 0.63 cells and a doorway should admit a standing human. Place tall façades on the far edge and cut down foreground walls. Give the party a continuous quiet floor through the focal point. Match the taproom master’s broad navy ink, three value clusters, warm upper-left highlights and violet contact shade. Reserve strong accents for lanterns and landmarks.

Run the gm-diorama Playwright study and compare the same viewport and zoom. Pass when the silhouette, entrances and feet remain readable with a selected actor both in front and behind a prop. Reject stretched front views, clipped ridges and distracting repeats.

The first snowStreet test showed that even small, high-contrast cobbles distract from actors. Reduce material contrast in the offline surface conversion where needed. Check packed plates on the map before changing character sizes. Review the initial deployment with no selection so focus fading cannot hide a bad placement.

## Design the place before placing the party

Read the empty [old clearing](../../../docs/sprite-studies/production/environment/composition/original/woodlandCamp-32-empty.png) and the [camp by the trail](../../../docs/sprite-studies/production/environment/composition/refined/woodlandCamp-32-empty.png). The old tents have no common destination. Start with a clearing and its approaches, then gather tents and seats around the fire. Use shared crowns and irregular group sizes. Vary the route on a second seed. Look for purposeful asymmetry, clear entries, quiet floors and a scale consistent with one standing figure.

In the [old street](../../../docs/sprite-studies/production/environment/composition/original/snowStreet-32.png), one row of façades leaves a plaza. The [crossing](../../../docs/sprite-studies/production/environment/composition/refined/snowStreet-32.png) uses returning blocks, a separate pavement, trade near shop doors and low foreground walls. Trace where a pedestrian would go before approving the layout. Clusters of activity can occupy the center while leaving usable routes around them.
