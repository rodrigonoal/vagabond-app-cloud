# Orc vest pose study

[Illustrated master](master.png) · [Exact commission and source references](master.md) · [Isolated bodies](isolated.png) · [Native](native.png) · [Enlarged](enlarged.png)

## Identity

The [supplied look rendered with the old atlas](identity.png) corresponds to the masculine Orc with the mane and waistcoat. The brief specifically requests a female Orc. The pilot takes the crest and vest from the [feminine catalog](feminine-reference.png), second row and second column. She retains the screenshot's stone skin, copper hair, brown eyes, walnut leather, plain face and cream cuffs. The existing vest supplies the lower sash, skirt and boots. Its original crossed straps above the belt give way to a sleeveless work vest over an ivory shirt with linen wraps, following the screenshot.

## Source and registration

The original civilian plate at `orc.txt` slot 13 includes both resting arms. A grip replaces part of the garment through the hand mask in `miniature.ts`. On this body that method leaves little visible structure between the upper arm and wrist. The shirt and cuffs in this benchmark belong to the same drawing as the arms. The shared renderer places equipment at the painted grips and shows the knuckles over the handle.

The [packer](pack.mjs) verifies the source hashes, preserves the planted feet, keys fur-free green skin and teal fabric, then fits the buckle to (46, 66) in every frame. Each source crop uses one common scale. The forearm masks retain the illustrated wraps in front of trailing hair. The fist masks resolve handle depth. An eighth drawing covers a single grip on the opposite side without swapping her asymmetric clothing.

| Pose | Screen left | Screen right |
| --- | --- | --- |
| Relax | 24, 69 | 68, 69 |
| Single | 23, 50 | 68, 69 |
| Dual | 22, 52 | 68, 51 |
| Two-handed | 24, 51 | 45, 65 |
| Strike | 7, 47 | 62, 65 |
| Cast | 19, 35 | 66, 67 |
| Brace | 47, 51 | 67, 67 |
| Offhand | 23, 68 | 74, 41 |

## Pilot verification

The first composition hid the raised palm and the upper part of the braced wrist behind the hair. The separate foreground masks keep both visible. At first the guard disappeared into the sword hand and the blade at full extension crossed the comparison cell boundary. Both details are visible after adjusting the shared equipment anchors and enlarging the cell. See the [native comparison](pilot.png) and [opposite facing at table scale](table-east.png). The bow is carried upright in the lead hand.

This is a visual checkpoint for one outfit. The images use the isolated full-stack renderer proof page. The production creator, GM map, other garments and the full release catalog remain outside this pilot.

Run from the repository root with Node 24.

```sh
node docs/sprite-studies/production/review/pose-pilot/orc/pack.mjs --check --inspect
node docs/sprite-studies/production/review/pose-pilot/orc/inspect.mjs
```

Append `--write` to the packer instead of `--check` to rebuild only `apps/web/src/art/atlas/pose-orc.json`.
