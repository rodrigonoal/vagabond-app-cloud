# Male human vest pieces

The [source](vest-v1.png) and its [prompt](vest-v1.txt) preserve the sixteen illustrations. The master has four rows, read from left to right. The first member of each limb pair is the character's right side in the west view. Each side comes from its own source cell.

| Row | First | Second | Third | Fourth |
| --- | --- | --- | --- | --- |
| 1 | Torso 34×30 | Belt 35×21 | Right sleeve 15×16 | Left sleeve 15×16 |
| 2 | Right forearm 12×12 | Left forearm 12×12 | Right fist 12×10 | Left fist 12×10 |
| 3 | Right thigh 15×17 | Left thigh 15×17 | Right boot 16×13 | Left boot 16×13 |
| 4 | Right grip 13×13 | Left grip 13×13 | Right open 16×16 | Left open 16×16 |

Use Node 24 and the player artwork dependencies from the repository root. The first command rebuilds the JSON atlas, [measurements](vest-index.json) and two proof sheets. The second compares the committed bytes without writing.

```sh
node scripts/player-art/marionette-human.mjs --write
node scripts/player-art/marionette-human.mjs
```

The packer uses the existing player atlas extractor. It separates connected components at alpha 110 and votes on full-resolution material keys before reduction. Numeric JSON pixels preserve the material slots that the normal vest receives after the human garment accent pass. The original source outfit is human.png row three, column two, or slot 9 in human.txt.

| Keys in this plate | Meaning |
| --- | --- |
| 255 | Transparent |
| 0 through 3 | Fixed outline, inner cuffs and indigo shades |
| 5, 6, 41 | Fixed glove leather |
| 15 | Fixed gold buckle and pouch clasp |
| 50, 52 | Fabric shades 0 and 1 |
| 55, 56 | Skin shades 0 and 1 |
| 73, 74 | Trim shades 0 and 1 on straps, shoulder caps and belt. Use fixed 5 and 6 for legacy leather. |

The [native](vest-native.png) and [fivefold](vest-enlarged.png) sheets each repeat the same sixteen cells three times. The first set shows teal, sand and legacy leather. The second uses jade trim. The third uses pearl fabric, ebony skin and crimson trim. Every cell is checked in both directions using the miniature painter.

The sloped cuffs retain their inner indigo arc. The open leather gloves each have four illustrated digits. The gripping gloves retain the separate thumb and three curved finger bands. The original unarmed vest has exposed hands, so these gloved variants need a separate appearance decision before use as a replacement. These proofs cover isolated pieces only. Attachment, pose and in-game reviews are separate.
