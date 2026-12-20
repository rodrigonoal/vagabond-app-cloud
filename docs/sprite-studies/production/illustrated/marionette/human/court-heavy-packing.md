# Male human court and heavy armor

The [master](court-heavy-v1.png) and [prompt](court-heavy-v1.txt) cover two outfits. The court reference is [human](../../../source/human.png) row three, column three, slot 10 in `human.txt`. Heavy armor is [illustrated human](../../human.png) row one, column three, slot 122 in `armored.txt`. Their garment accent slots are 2 and 10. The JSON uses `court.parts` and `heavy.parts`.

Read left to right. Court occupies rows 1 and 2, heavy armor rows 3 and 4. Each limb comes from its own source component. The right side appears on the left of the west-facing sheet. The `belt` slot holds a divided hem.

| Rows | First | Second | Third | Fourth | Fifth |
| --- | --- | --- | --- | --- | --- |
| 1 and 3 | Torso 34×30 | Hip panel 35×21 | Right sleeve 15×16 | Left sleeve 15×16 | Right forearm 12×12 |
| 2 and 4 | Left forearm 12×12 | Right thigh 15×17 | Left thigh 15×17 | Right boot 16×13 | Left boot 16×13 |

Use Node 24 from the repository root. The first command rebuilds the atlas and three proof files. The second verifies them without writing, normalizing Windows line endings in JSON.

```sh
node scripts/player-art/marionette-clothes.mjs --write
node scripts/player-art/marionette-clothes.mjs
```

The existing player extractor separates components at alpha 110. Each reduced pixel uses the winning material from the full-size samples. The [index](court-heavy-index.json) records hashes, dimensions, material counts, vest registration points and hardware rows. The packer checks each joint against the opaque mask and checks the sole one pixel above its bottom edge.

| Keys | Material |
| --- | --- |
| 255 | Transparent |
| 0 through 3 | Fixed outline, inner cuffs, trousers and boots |
| 14, 15 | Fixed gold on both court buttons and the armor clasp |
| 20, 22, 23, 24 | Fixed armor plates, pauldrons and bracers |
| 50, 52 | Fabric shades 0 and 1 |
| 55, 56 | Skin shades 0 and 1 on bare court forearms |
| 75 | Trim shade 2 on lapels, pauldrons and hems. Use fixed 15 when no trim is selected. |

The old court embroidery used three shades. This master has a single bright edge tone. The [native](court-heavy-native.png) and [fivefold](court-heavy-enlarged.png) sheets show teal fabric and sand skin with default gold edging, then jade edging, then pearl fabric, ebony skin and crimson edging. The isolated painter checks both directions for every cell and palette.

The two court buttons occupy rows 12–16 and 19–23. The armor clasp occupies rows 5–9. Check the clasp against the chin and the lower button against the hip panel in assembly. With the panel in front, torso pivot [17,12], hip pivot [17,9] and vertically aligned joints, 16 of 16 lower button pixels remain visible at 20 pixels between joints, 11 at 18 and none at 14. These are isolated mask measurements. The assembled character, gestures and in-game views require separate review.
