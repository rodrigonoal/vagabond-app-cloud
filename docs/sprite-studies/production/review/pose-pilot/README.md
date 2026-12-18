# Player pose study

## Scope

The pilot uses four individual bodies in the existing pixel renderer. The reference with stone skin, copper mane and brown waistcoat matches the [masculine Orc](orc/identity.png). The requested feminine Orc uses the corresponding crest and vest. The landed Harpy follows Harp in the GM Desk. The airborne anatomy stays separate. The remaining subjects are an ordinary Human and a Dwarf in heavy armor.

## Compare the four subjects

With the web development server running, open `/pose-review.html?actor=orc`. Each pair shows the current miniature on the left and the proposed one on the right. **Table** renders at half native scale. **Native** and **2×** keep hard pixel edges. **Face east** mirrors the whole composite. **Body poses** removes the weapons to expose the seven illustrated poses. **All gestures** compares casting, a sword strike and a punch at normal speed, quarter speed or the contact frame.

| Subject and source records | Equipment at native scale | Enlarged | East at table scale | Poses without props |
| --- | --- | --- | --- | --- |
| [Orc, vest](orc/README.md) | [Native](proof/orc-native.png) | [2×](proof/orc-large.png) | [East](proof/orc-east.png) | [Seven poses](proof/orc-poses.png) |
| [Harpy, mantle](harpy/README.md) | [Native](proof/harpy-native.png) | [2×](proof/harpy-large.png) | [East](proof/harpy-east.png) | [Seven poses](proof/harpy-poses.png) |
| [Human, scarf](human/README.md) | [Native](proof/human-native.png) | [2×](proof/human-large.png) | [East](proof/human-east.png) | [Seven poses](proof/human-poses.png) |
| [Dwarf, heavy armor](dwarf/README.md) | [Native](proof/dwarf-native.png) | [2×](proof/dwarf-large.png) | [East](proof/dwarf-east.png) | [Seven poses](proof/dwarf-poses.png) |

See the [contact frames](gestures.png) and [normal and slow playback](gestures.mp4). The comparison exercises the live GM gesture on the left. On the right each action draws a sequence of completed poses. The hand, sleeve and clothing change together. Head and ground registration stay fixed.

## Battlefield check

The test opens the local GM Desk and a separate player window. It renders the sample into the marker canvases only in the isolated browser test. Rows show Dwarf, Harpy, Human and Orc. Columns show rest, sword, two-handed axe, bow, sword and shield, and a casting palm. The last column starts at rest in the current scene. The last two columns face east.

| Window | Current | Proposed |
| --- | --- | --- |
| GM Desk | [Current](proof/gm-current.png) | [Proposed](proof/gm-pilot.png) |
| Player | [Current](proof/public-current.png) | [Proposed](proof/public-pilot.png) |

[Rendering checks](../../../../../tests/pose-review.test.ts) compare head landmarks, boots, grip coverage, visible iris pixels, reflection and the canvas edges. [Browser checks](../../../../../tests/e2e/pose-review.spec.ts) exercise both facings, three scales and playback. The paired-window test compares the 24 proposed rasters pixel for pixel and checks their ground position and pixel scale against the existing markers.

## What breaks the silhouette

* [miniature.ts](../../../../../apps/web/src/art/miniature.ts) starts from a complete relaxed illustration. Its `hideHand` test removes pixels around a wrist, with special boundaries for particular cuffs, hair, capes, tails and armor. The exposed edges vary with each garment. Harpy resting wrists are separately layered over the folded feathers in [harpy.ts](../../../../../apps/web/src/art/harpy.ts).
* [carry.ts](../../../../../apps/web/src/art/carry.ts) chooses a sleeve, maps fabric and glove colors separately from the coat, then puts its wrist socket on the grip. In a two-hand hold, the distance between hands comes from two points on a scaled weapon. The painted shoulder and the inferred shoulder can disagree, particularly under a broad Orc jaw or narrow wing root. Recoloring a standard sleeve also loses the original garment's specific bands and shadows.
* The original sheet uses a 96-pixel cell with 24 pixels of headroom and 128-pixel width for selected equipment. Several holds clamp a weapon to the old bounds. The illustration needs room to extend independently of the footprint.
* [gesture.ts](../../../../../apps/web/src/art/gesture.ts) extracts a sleeve or wrist from the resting composite. [gm-gesture.ts](../../../../../apps/web/src/sheet/gm-gesture.ts) rotates or translates that piece around a calculated joint. A raised arm inherits every gap, stray cuff pixel and incorrect shoulder from that starting pose.

## Pilot boundary

A complete illustrated pose occupies the body pass between trailing locks and the approved face. An authored pair of grips, a mask of the visible fingers and the weapon's own attachment points control depth and placement. All poses share the same cell origin. The review page caches the raster of each completed frame. The default table continues to use the previous artwork while this sample awaits visual approval.
