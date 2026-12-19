# Posing room

From develop on Node 24 run `npm start` and open [/marionette.html?pose](http://localhost:5173/marionette.html?pose). The Workshop link keeps version 1 skin projects available separately. Use `npm run measure:marionette` for the current automated checkpoint. The page and generated evidence are outside Vite's production inputs.

## Inspect and edit

Select a mannequin below the common floor or use Pair to compare two at the same scale. The phase slider controls a normalized motion cycle. Previous and Next move one sixtieth of that cycle. Toggle Bones, Joints, Axes, Reach, Silhouette, Onion skin and Pixel grid. In Solo, Human reference overlays the unarmed west-facing vest or its east mirror. The reference stays human when comparing a different profile.

Pose mode drags wrists, planted contacts and the primary grip for two-handed tools. A red warning marks an unreachable target. Release targets before checking the unmodified clip. Anatomy mode drags the shoulder span. Sliders adjust rest proportions independently of a character's identity. Undo retains up to 40 previous studies. Save writes only to the local posing namespace. Export downloads the study as JSON including imported proxy markup. Reload recovers local data. Import restores exported JSON on another checkout. The editor does not write hero, campaign or encounter data.

The [human reference](evidence/landmarks.json) uses the approved bare head and vest. Native drawing coordinates start at canvas (0,24). Move to rig space by subtracting 48 from x and subtracting y from 92. A west-facing right hand is near the viewer. East reflects once around the center of the pose. Positions remain continuous. At default diorama scale one unit becomes 1.17/96 cells for a standing player. The [fit report](guides/human-fit.json) compares 25 points. Zero residual against the construction points establishes registration only. Hidden joints and true lengths remain estimates. The older skull marker sits nine pixels below the bare calotte before the outer outline.

## From rig to editable guide

The [index](guides/index.json) lists 13 candidate combinations covering seven biped profiles, two upper body variants each for wings and centaurs, and two fluid controls. Add a body by selecting an existing graph and defining independent ratios in body.ts. Declare the new origin in proportions.ts. Regenerate the catalog after reviewing the diff. Avoid using an implicit fallback for a new ID.

```sh
node --import tsx scripts/marionette/templates.mjs --write
node --import tsx scripts/marionette/reimport.mjs
```

Open [standard.svg](guides/standard.svg) at native size. Each artboard uses the same ground origin given in [standard.json](guides/standard.json). Coordinates in the JSON are relative to the artboard. Each named group has joint centers, parent links, short green attachment axes, guide cut lines, amber four-pixel overlap suggestions, a muted costume envelope, and purple prop axes. Swept bounds include joint padding sampled at 101 phases per implemented action. They do not predict the final costume silhouette. Keep near and far sleeves, palms, props, hidden underpaint and the unarmed torso separate. Leave the far elbow behind the body when the support hand crosses in front. Keep alternate drawings for extreme bends once art production begins.

Open [standard-parts.svg](guides/standard-parts.svg) and edit the sleeve, glove or weapon polygon directly. Retain the three IDs, anchor attributes and ground marker. Use simple convex polygons with transforms applied before saving. Fit SVG in Solo binds the grip artboard to the current profile. A point along the link uses fractional distance. Its transverse distance stays in native pixels. The projection uses the same named sockets after matrix updates in both facings. These are geometric controls only. They are never used as player illustrations.

The test compares the projected anchor witnesses of all three parts to the sampled joints. It excludes occupied grips during wing flight. The numerical result measures attachment continuity. It excludes style, silhouette quality and visual timing. Existing character parts remain on the baseline compositor.

## Current evidence

- [Lineup](evidence/proxy-lineup.png), [human overlay](evidence/proxy-human.png) and [short profiles](evidence/proxy-short.png).
- Reimported [standard](evidence/proxy-standard.png), [broad](evidence/proxy-broad.png), [short broad](evidence/proxy-short-broad.png), [very slender](evidence/proxy-very-slender.png) and [wing](evidence/proxy-wing-standard.png).
- The [first wing capture](evidence/wing-before.png) hid the far grip despite exact joint math. The revised tool retains its rear handle and brings the far forearm and glove forward at contact. The short broad axe used to slide from 12 to 14 pixels of separation. It now keeps a 14-pixel span throughout the clip.
